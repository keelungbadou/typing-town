// /api/mail — Real Post Office Mail with Profanity Filter via Firebase RTDB
import crypto from "node:crypto";
import {
  getSession,
  isRtdbConfigured,
  rtdbGet,
  rtdbSet,
} from "./_firebase.js";
import { containsProfanity } from "../js/profanity_filter.js";
import { canViewerSeePlayer, getTownSettings } from "./_settings.js";

const POSTAGE_COINS = 5;

function formatPublicLabel(p) {
  if (!p) return "小鎮同學";
  if (p.role === "student") {
    const nick = String(p.nickname || "").trim();
    const cls = String(p.className || "").trim();
    const seat = String(p.seatNo || "").trim();
    const meta = [cls, seat ? `${seat}號` : ""].filter(Boolean).join(" ");
    if (nick && meta) return `${meta} · ${nick}`;
    if (nick) return nick;
    if (meta) return meta;
    return "小鎮同學";
  }
  return String(p.nickname || p.displayName || "小鎮同學").trim();
}
const MAX_MESSAGE_LEN = 200;

export default async function handler(req, res) {
  if (!isRtdbConfigured()) {
    return res.status(200).json({ ok: false, fallback: true, error: "FIREBASE_NOT_CONFIGURED" });
  }

  const sess = getSession(req);
  if (!sess) {
    if (req.method === "GET") {
      res.setHeader("Cache-Control", "private, no-store");
      return res.status(200).json({ ok: true, inbox: [], unreadCount: 0, authenticated: false });
    }
    return res.status(401).json({ ok: false, error: "尚未登入" });
  }

  try {
    if (req.method === "GET") {
      res.setHeader("Cache-Control", "private, no-store");
      const box = (await rtdbGet(`mail/${sess.uid}`, {})) || {};
      const inbox = Object.values(box)
        .filter(Boolean)
        .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
        .slice(0, 50);
      const unreadCount = inbox.filter((m) => !m.read).length;
      return res.status(200).json({ ok: true, inbox, unreadCount });
    }

    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
      const action = String(body.action || "send");

      const isValidMailId = (id) => /^m_\d+_[a-f0-9]{6}$/.test(String(id || ""));

      if (action === "mark_read") {
        const mailId = String(body.mailId || "").trim();
        const box = (await rtdbGet(`mail/${sess.uid}`, {})) || {};
        if (mailId) {
          if (isValidMailId(mailId) && box[mailId]) {
            await rtdbSet(`mail/${sess.uid}/${mailId}`, { read: true }, "PATCH");
          }
        } else {
          for (const [id, msg] of Object.entries(box)) {
            if (isValidMailId(id) && msg && !msg.read) {
              await rtdbSet(`mail/${sess.uid}/${id}`, { read: true }, "PATCH");
            }
          }
        }
        return res.status(200).json({ ok: true });
      }

      if (action === "delete") {
        const mailId = String(body.mailId || "").trim();
        if (!isValidMailId(mailId)) return res.status(400).json({ ok: false, error: "無效的信件編號" });
        await rtdbSet(`mail/${sess.uid}/${mailId}`, null, "DELETE");
        return res.status(200).json({ ok: true });
      }

      if (action === "send") {
        const toUidRaw = String(body.toUid || "").trim();
        const toNameRaw = String(body.toName || "").trim();
        const message = String(body.message || "").trim();

        if (!message) {
          return res.status(400).json({ ok: false, error: "請先寫下信件內容喔！" });
        }
        if (message.length > MAX_MESSAGE_LEN) {
          return res.status(400).json({ ok: false, error: `信件最多 ${MAX_MESSAGE_LEN} 個字喔！` });
        }
        if (containsProfanity(message)) {
          return res.status(400).json({ ok: false, error: "信件內容含有不雅字眼，請修改成友善的話再寄出喔！" });
        }

        const [allPlayersRaw, settings] = await Promise.all([rtdbGet("players", {}), getTownSettings()]);
        const allPlayers = allPlayersRaw || {};
        const sender = allPlayers[sess.uid];
        if (!sender || (sender.role !== "admin" && (sender.status !== "approved" || Number(sender.sessionVer || 0) !== Number(sess.ver || 0)))) {
          return res.status(401).json({ ok: false, error: "登入狀態已失效，請重新登入" });
        }
        if (sender.role === "student" && !String(sender.nickname || "").trim()) {
          return res.status(400).json({ ok: false, error: "請先到「個人設定」設定暱稱，才能寄信與收信喔！" });
        }

        // Resolve recipient by uid first, then exact nickname / displayName / email
        let recipient = toUidRaw ? allPlayers[toUidRaw] : null;
        if (!recipient && toNameRaw) {
          const norm = toNameRaw.toLowerCase();
          recipient = Object.values(allPlayers).find((p) => {
            if (!p || p.status === "pending" || p.status === "rejected") return false;
            return String(p.nickname || "").trim().toLowerCase() === norm
              || String(p.displayName || "").trim().toLowerCase() === norm
              || String(p.email || "").trim().toLowerCase() === norm;
          }) || null;
        }
        if (!recipient || recipient.status === "pending" || recipient.status === "rejected") {
          return res.status(404).json({ ok: false, error: "找不到這位收件人，請從名單選擇或輸入正確暱稱！" });
        }
        if (recipient.role === "student" && !String(recipient.nickname || "").trim()) {
          return res.status(400).json({ ok: false, error: "對方尚未設定暱稱，暫時無法收信喔！" });
        }
        if (recipient.uid === sess.uid) {
          return res.status(400).json({ ok: false, error: "不能寄信給自己喔，選一位同學寄信吧！" });
        }
        if (sess.role !== "admin" && !canViewerSeePlayer(sender, recipient, settings)) {
          return res.status(403).json({ ok: false, error: "只能寄信給同一群組的同學喔！" });
        }

        const senderCoins = Number(sender.coins || 0);
        if (senderCoins < POSTAGE_COINS) {
          return res.status(400).json({ ok: false, error: `郵資不夠喔！寄一封信需要 ${POSTAGE_COINS} 金幣（目前 ${senderCoins}）。` });
        }

        const mailId = `m_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
        const mailEntry = {
          id: mailId,
          fromUid: sess.uid,
          fromName: formatPublicLabel(sender).slice(0, 40),
          fromClass: String(sender.className || "").trim(),
          toUid: recipient.uid,
          toName: formatPublicLabel(recipient).slice(0, 40),
          toClass: String(recipient.className || "").trim(),
          message,
          flagged: false,
          createdAt: Date.now(),
          read: false,
        };

        const newCoins = senderCoins - POSTAGE_COINS;
        await rtdbSet(`mail/${recipient.uid}/${mailId}`, mailEntry);
        await rtdbSet(`players/${sess.uid}`, { coins: newCoins, updatedAt: Date.now() }, "PATCH");

        return res.status(200).json({
          ok: true,
          mailId,
          toName: mailEntry.toName,
          coins: newCoins,
          postage: POSTAGE_COINS,
        });
      }

      return res.status(400).json({ ok: false, error: "Unknown action" });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("[api/mail]", err);
    return res.status(500).json({ ok: false, fallback: true, error: "郵局暫時忙碌中，請稍後再試" });
  }
}
