import { tr, isEn } from "./i18n.js?v=88";
import { isSoundEnabled, playTimerTick, playTimerEndBell } from "./sfx.js?v=156";
import { resolveVoiceNameKey } from "./mafia_names.js?v=124";
import { openRoomPrivacyChoiceModal, openPublicRoomsModal, registerPublicRoom, unregisterPublicRoom, saveActiveRoomSession, markActiveRoomManualLeave, clearActiveRoomSession, copyTextSafe, readClipboardSafe } from "./public_rooms.js?v=156";

const END_REACTION_EMOJIS = ["🔥", "🧠", "😂", "🤡", "💩", "👏"];
import {
  isLoggedIn,
  getCurrentUser,
  avatarImgSrc,
  openLobbyPlayerActionsModal,
  renderLobbyFriendsInviteHtml,
  bindLobbyFriendsInvite,
  isFriendUserId,
  recordMafiaResult,
  incrementAchievement,
  showTopToast,
} from "./profile.js?v=156";

const NOTEBOOK_STAMPS = [
  { id: "suspect", emoji: "❓", label: "Мутный", danger: false },
  { id: "civilian", emoji: "✅", label: "Мирный", danger: false },
  { id: "mafia", emoji: "🔫", label: "Мафия", danger: true },
  { id: "commissar", emoji: "🕵️", label: "Ком", danger: false },
  { id: "doctor", emoji: "🩺", label: "Док", danger: false },
  { id: "butterfly", emoji: "🦋", label: "Бабочка", danger: false },
  { id: "maniac", emoji: "🔪", label: "Маньяк", danger: true },
];

const FIREBASE_DB_URL = "https://clash-royale-spy-default-rtdb.firebaseio.com";
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const MAFIA_ROLES = {
  host_mod: { id: "host_mod", title: "Ведущий", titleEn: "Host", emoji: "🎩", color: "#e8c872", desc: "Видит роли, управляет ночью, днём и голосованием", descEn: "Sees all roles and runs Night, Day & Voting phases", arts: ["assets/mafia/host_1.jpg?v=2", "assets/mafia/host_2.jpg?v=2", "assets/mafia/host_3.jpg?v=2"] },
  mafia: { id: "mafia", title: "Мафия", titleEn: "Mafia", emoji: "🔫", color: "#e53935", desc: "Просыпается 2-й и выбирает жертву вместе с напарниками", descEn: "Wakes 2nd at night to eliminate a target with teammates", arts: ["assets/mafia/mafia_1.jpg?v=2", "assets/mafia/mafia_2.jpg?v=2", "assets/mafia/mafia_3.jpg?v=2"] },
  commissar: { id: "commissar", title: "Комиссар", titleEn: "Detective", emoji: "🕵️", color: "#42a5f5", desc: "Просыпается последним и проверяет 1 игрока: мафия он или нет", descEn: "Wakes last at night to investigate one player for Mafia", arts: ["assets/mafia/commissar_1.jpg?v=2", "assets/mafia/commissar_2.jpg?v=2", "assets/mafia/commissar_3.jpg?v=2"] },
  doctor: { id: "doctor", title: "Доктор", titleEn: "Doctor", emoji: "🩺", color: "#2ecc71", desc: "Спасает от 1 атаки ночью (от двойной атаки Мафии и Маньяка не спасёт; нельзя себя в 1-ю ночь и 2 раза подряд одного)", descEn: "Saves from 1 night attack (cannot survive double Mafia+Killer attack; no self-heal Night 1 or repeat)", arts: ["assets/mafia/doctor_1.jpg?v=2", "assets/mafia/doctor_2.jpg?v=2", "assets/mafia/doctor_3.jpg?v=2"] },
  butterfly: { id: "butterfly", title: "Ночная бабочка", titleEn: "Escort", emoji: "🦋", color: "#e066ff", desc: "Просыпается 1-й: защита, алиби на день и отмена ночного хода гостя (но если гость-Маньяк выбрал саму Бабочку - она гибнет; нельзя к себе и 2 раза подряд)", descEn: "Wakes 1st: protects guest, gives day alibi & blocks their night action (unless guest Serial Killer targets her)", arts: ["assets/mafia/butterfly_1.jpg?v=2", "assets/mafia/butterfly_2.jpg?v=2", "assets/mafia/butterfly_3.jpg?v=2"] },
  maniac: { id: "maniac", title: "Маньяк", titleEn: "Serial Killer", emoji: "🔪", color: "#ff9800", desc: "Играет сам за себя, просыпается 3-м и может убить любого, даже мафию", descEn: "Solo neutral killer - wakes 3rd to eliminate any player, even Mafia", arts: ["assets/mafia/maniac_1.jpg?v=2", "assets/mafia/maniac_2.jpg?v=2", "assets/mafia/maniac_3.jpg?v=2"] },
  civilian: { id: "civilian", title: "Мирный", titleEn: "Civilian", emoji: "🧑", color: "#9a9aaa", desc: "Днём ищет мафию и маньяка и голосует на изгнании", descEn: "Hunts Mafia & Serial Killer during the day and votes to banish suspects", arts: ["assets/mafia/civilian_1.jpg?v=2", "assets/mafia/civilian_2.jpg?v=2", "assets/mafia/civilian_3.jpg?v=2"] },
};
function roleTitle(r) { return isEn() ? (r?.titleEn || r?.title || "") : (r?.title || ""); }
function roleDesc(r) { return isEn() ? (r?.descEn || r?.desc || "") : (r?.desc || ""); }

function pickMafiaRoleArt(roleId, seed = "") {
  const ro = MAFIA_ROLES[roleId];
  if (!ro || !Array.isArray(ro.arts) || ro.arts.length === 0) return "";
  if (!seed || ro.arts.length === 1) return ro.arts[0];
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = ((h << 5) - h + seed.charCodeAt(i)) | 0;
  }
  return ro.arts[Math.abs(h) % ro.arts.length];
}

const NIGHT_ORDER = ["butterfly", "mafia", "maniac", "doctor", "commissar"];
const ASSIGNABLE_ROLES = ["mafia", "commissar", "doctor", "butterfly", "maniac", "civilian"];

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function genCode() {
  let s = "";
  for (let i = 0; i < 6; i++) s += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return s;
}

function genId() {
  return "mw_" + Math.random().toString(36).slice(2, 10);
}

async function fbReq(method, path, body = null) {
  const res = await fetch(`${FIREBASE_DB_URL}${path}`, {
    method,
    cache: "no-store",
    headers: body !== null ? { "Content-Type": "application/json" } : undefined,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function rolesForPlayerCount(count) {
  const n = Math.max(4, count);
  const res = ["host_mod", "mafia", "commissar", "civilian"];
  if (n >= 5) res.push("doctor");
  if (n >= 6) res.push("butterfly");
  if (n >= 7) res.push("maniac");
  for (let k = 8; k <= n; k++) {
    res.push(k % 3 === 0 ? "mafia" : "civilian");
  }
  return res;
}

function sortedPlayersOf(room) {
  return Object.values(room?.players || {}).sort((a, b) => {
    if (Boolean(a.isHost) !== Boolean(b.isHost)) return a.isHost ? -1 : 1;
    return (a.name || "").localeCompare(b.name || "", "ru");
  });
}

function nextAliveNightRole(room, afterRole) {
  const startIdx = !afterRole ? 0 : NIGHT_ORDER.indexOf(afterRole) + 1;
  const players = Object.values(room.players || {});
  for (let i = startIdx; i < NIGHT_ORDER.length; i++) {
    const rid = NIGHT_ORDER[i];
    // Будим все ночные роли, которые есть в партии (даже если роль уже выбыла - ведущий сам нажмёт «Закончить ход»)
    if (players.some((p) => p.role === rid)) return rid;
  }
  return "";
}

function disabledReasonForTarget(room, actor, target) {
  if (!target.alive || target.id === room.moderatorId) return "Недоступен";
  switch (actor.role) {
    case "commissar":
      return target.id === actor.id ? "Нельзя проверить себя" : null;
    case "doctor":
      if ((room.nightNumber || 1) <= 1 && target.id === actor.id) return "Нельзя лечить себя в 1-ю ночь";
      if (room.lastDoctorTarget && room.lastDoctorTarget === target.id) return "Лечили прошлой ночью";
      return null;
    case "butterfly":
      if (target.id === actor.id) return "Нельзя к себе";
      if (room.lastButterflyTarget && room.lastButterflyTarget === target.id) return "Были прошлой ночью";
      return null;
    case "maniac":
      return target.id === actor.id ? "Нельзя убить себя" : null;
    default:
      return null;
  }
}

function actionFeedback(roleId, target, blockedByButterfly = false) {
  switch (roleId) {
    case "commissar":
      if (blockedByButterfly) {
        return { text: "🦋 Бабочка зовёт...", color: "purple" };
      }
      return target.role === "mafia"
        ? { text: `Ведущий: ${target.name} - МАФИЯ!`, color: "red" }
        : { text: `Ведущий: ${target.name} - НЕ мафия.`, color: "green" };
    case "mafia":
      return { text: `Вы (Мафия) выбрали целью игрока ${target.name}`, color: "red" };
    case "doctor":
      return { text: `Вы (Доктор) вылечили игрока ${target.name}`, color: "green" };
    case "butterfly":
      return { text: `Вы (Ночная бабочка) провели ночь с игроком ${target.name}`, color: "gold" };
    case "maniac":
      return { text: `Вы (Маньяк) атаковали игрока ${target.name}`, color: "red" };
    default:
      return { text: "Выбор подтверждён", color: "gold" };
  }
}

function checkWinner(room) {
  const aliveActive = Object.values(room.players || {}).filter(
    (p) => p.alive && p.id !== room.moderatorId && p.role !== "host_mod"
  );
  const aliveMafia = aliveActive.filter((p) => p.role === "mafia").length;
  const aliveManiac = aliveActive.filter((p) => p.role === "maniac").length;
  const aliveNonMafia = aliveActive.length - aliveMafia;

  if (aliveActive.length === 0) {
    return {
      ...room,
      phase: "FINISHED",
      winner: "draw",
      winnerReason: "Город опустел... Никто не пережил эту ночь - в живых не осталось ни одного жителя!",
    };
  }
  if (aliveActive.length === 2 && aliveMafia === 1 && aliveManiac === 1) {
    return {
      ...room,
      phase: "MODERATOR_DECISION",
      winner: "",
      winnerReason: "Мафия и Маньяк остались 1 на 1! Ведущий выбирает победителя.",
    };
  }
  if (aliveMafia > 0 && aliveManiac === 0 && aliveMafia >= aliveNonMafia) {
    return {
      ...room,
      phase: "FINISHED",
      winner: "mafia",
      winnerReason: "Мафия сравнялась по численности с мирными и захватила город!",
    };
  }
  if (aliveMafia > 0 && aliveManiac > 0 && aliveMafia > aliveNonMafia) {
    return {
      ...room,
      phase: "FINISHED",
      winner: "mafia",
      winnerReason: "Мафия получила численное превосходство над всеми оставшимися и захватила город!",
    };
  }
  if (aliveMafia === 0 && aliveManiac === 0) {
    return {
      ...room,
      phase: "FINISHED",
      winner: "civilians",
      winnerReason: "Вся мафия и маньяк обезврежены! Город спит спокойно.",
    };
  }
  if (aliveMafia === 0 && aliveManiac > 0 && aliveActive.length - aliveManiac <= 1) {
    return {
      ...room,
      phase: "FINISHED",
      winner: "maniac",
      winnerReason: "Мафия повержена, а в живых не осталось сил остановить Маньяка - Маньяк победил!",
    };
  }
  return room;
}

function resolveNight(room) {
  const players = {};
  Object.entries(room.players || {}).forEach(([k, v]) => {
    players[k] = { ...v };
  });
  const pName = (id) => players[id]?.name || "?";
  const pNameRole = (id) => {
    const pl = players[id];
    if (!pl) return "?";
    const rt = (MAFIA_ROLES[pl.role] || MAFIA_ROLES.civilian).title;
    return `${pl.name} (${rt})`;
  };
  const lines = [];
  const publicLines = [];
  const killedSet = new Set();

  const docTarget = room.nightDoctorTarget || "";
  const docActor = room.nightDoctorActor || "";
  const butTarget = room.nightButterflyTarget || "";
  const butActor = room.nightButterflyActor || "";
  const mafTarget = room.nightMafiaTarget || "";
  const manTarget = room.nightManiacTarget || "";
  const manActor = room.nightManiacActor || "";
  const commTarget = room.nightCommissarTarget || "";
  const commActor = room.nightCommissarActor || "";

  const mafIds = Array.isArray(room.nightMafiaActors) && room.nightMafiaActors.length
    ? room.nightMafiaActors
    : Object.values(players).filter((p) => p.alive && p.role === "mafia").map((p) => p.id);
  const mafNames = mafIds.map(pName);

  // 1. Ночная бабочка отменяет ход своего гостя (кроме случая, когда гость-Маньяк выбрал саму Бабочку!)
  const hasBut = Boolean(butTarget && butActor);
  const mafBlocked = Boolean(hasBut && mafTarget && mafIds.length === 1 && mafIds[0] === butTarget);
  const manBlocked = Boolean(hasBut && manTarget && manActor && manActor === butTarget && manTarget !== butActor);
  const docBlocked = Boolean(hasBut && docTarget && docActor && docActor === butTarget);
  const commBlocked = Boolean(hasBut && commTarget && commActor && commActor === butTarget);

  const effectiveMafTarget = mafBlocked ? "" : mafTarget;
  const effectiveManTarget = manBlocked ? "" : manTarget;
  const effectiveDocTarget = docBlocked ? "" : docTarget;

  let doctorUsed = false;
  let butterflySaved = false;

  if (mafBlocked) {
    lines.push({
      text: `Ночная бабочка (${pName(butActor)}) отвлекла Мафию (${mafNames.join(", ")}) - выстрел Мафии отменён`,
      color: "white",
    });
  }
  if (manBlocked) {
    lines.push({
      text: `Ночная бабочка (${pName(butActor)}) отвлекла Маньяка (${pName(manActor)}) - его нападение отменено`,
      color: "white",
    });
  }
  if (docBlocked) {
    lines.push({
      text: `Ночная бабочка (${pName(butActor)}) отвлекла Доктора (${pName(docActor)}) - лечение этой ночью отменено`,
      color: "white",
    });
  }

  // 2. Двойная атака Мафии и Маньяка по одной цели (Доктор спасает только от одной атаки!)
  const sameAttackTarget = Boolean(effectiveMafTarget && effectiveManTarget && effectiveMafTarget === effectiveManTarget);
  if (sameAttackTarget) {
    const t = effectiveMafTarget;
    lines.push({
      text: `Мафия (${mafNames.join(", ")}) и Маньяк (${pName(manActor)}) одновременно напали на игрока ${pNameRole(t)}`,
      color: "red",
    });
    if (hasBut && t === butTarget) {
      butterflySaved = true;
      lines.push({
        text: `Но Ночная бабочка (${pName(butActor)}) забрала игрока ${pNameRole(t)}, поэтому он остался жив`,
        color: "white",
      });
      publicLines.push({
        text: `Мафия и Маньяк атаковали ${pName(t)}, но Ночная бабочка забрала`,
        color: "white",
      });
    } else if (effectiveDocTarget && t === effectiveDocTarget) {
      doctorUsed = true;
      killedSet.add(t);
      lines.push({
        text: `Доктор (${pName(docActor)}) вылечил игрока ${pNameRole(t)} от одной атаки, но вторую рану он не пережил`,
        color: "red",
      });
      publicLines.push({
        text: `Мафия и Маньяк атаковали ${pName(t)} - Доктор пытался спасти, но от двойной атаки игрок погиб`,
        color: "red",
      });
    } else {
      killedSet.add(t);
      publicLines.push({
        text: `Мафия и Маньяк убили ${pName(t)}`,
        color: "red",
      });
    }
  } else {
    // 2а. Атака Мафии
    if (effectiveMafTarget) {
      const mafVerb = mafNames.length > 1 ? "убили" : "убила";
      if (effectiveDocTarget && effectiveMafTarget === effectiveDocTarget) {
        doctorUsed = true;
        lines.push({
          text: `Мафия (${mafNames.join(", ")}) напала на игрока ${pNameRole(effectiveMafTarget)}, но Доктор (${pName(docActor)}) вылечил его - игрок остался жив`,
          color: "green",
        });
        publicLines.push({
          text: `Мафия атаковала ${pName(effectiveMafTarget)}, но Доктор вылечил`,
          color: "green",
        });
      } else if (hasBut && effectiveMafTarget === butTarget) {
        butterflySaved = true;
        lines.push({
          text: `Мафия (${mafNames.join(", ")}) напала на игрока ${pNameRole(effectiveMafTarget)}, но Ночная бабочка (${pName(butActor)}) забрала его - игрок остался жив`,
          color: "white",
        });
        publicLines.push({
          text: `Мафия атаковала ${pName(effectiveMafTarget)}, но Ночная бабочка забрала`,
          color: "white",
        });
      } else {
        killedSet.add(effectiveMafTarget);
        lines.push({
          text: `Мафия (${mafNames.join(", ")}) ${mafVerb} игрока ${pNameRole(effectiveMafTarget)}`,
          color: "red",
        });
        publicLines.push({
          text: `Мафия убила ${pName(effectiveMafTarget)}`,
          color: "red",
        });
      }
    }

    // 2б. Атака Маньяка
    if (effectiveManTarget && manActor) {
      if (effectiveDocTarget && effectiveManTarget === effectiveDocTarget) {
        doctorUsed = true;
        lines.push({
          text: `Маньяк (${pName(manActor)}) напал на игрока ${pNameRole(effectiveManTarget)}, но Доктор (${pName(docActor)}) вылечил его - игрок остался жив`,
          color: "green",
        });
        publicLines.push({
          text: `Маньяк атаковал ${pName(effectiveManTarget)}, но Доктор вылечил`,
          color: "green",
        });
      } else if (hasBut && effectiveManTarget === butTarget) {
        butterflySaved = true;
        lines.push({
          text: `Маньяк (${pName(manActor)}) напал на игрока ${pNameRole(effectiveManTarget)}, но Ночная бабочка (${pName(butActor)}) забрала его - игрок остался жив`,
          color: "white",
        });
        publicLines.push({
          text: `Маньяк атаковал ${pName(effectiveManTarget)}, но Ночная бабочка забрала`,
          color: "white",
        });
      } else {
        killedSet.add(effectiveManTarget);
        lines.push({
          text: `Маньяк (${pName(manActor)}) убил игрока ${pNameRole(effectiveManTarget)}`,
          color: "red",
        });
        publicLines.push({
          text: `Маньяк убил ${pName(effectiveManTarget)}`,
          color: "red",
        });
      }
    }
  }

  // 3. Доктор (если не лечил атакованного и не был отвлечён Бабочкой)
  if (effectiveDocTarget && docActor && !doctorUsed) {
    lines.push({
      text: `Доктор (${pName(docActor)}) вылечил игрока ${pNameRole(effectiveDocTarget)}`,
      color: "white",
    });
    publicLines.push({
      text: `Доктор вылечил ${pName(effectiveDocTarget)}`,
      color: "white",
    });
  }

  // 4. Ночная бабочка: если убили саму Бабочку - погибает и её гость (даже если Доктор лечил гостя),
  // НО если Бабочка пришла к Маньяку и сам Маньяк выбрал её целью - Бабочка гибнет, а Маньяк выживает с алиби на день!
  if (hasBut) {
    const mafiaHitBut = Boolean(effectiveMafTarget === butActor && killedSet.has(butActor));
    const killedOnlyByGuestManiac = Boolean(killedSet.has(butActor) && effectiveManTarget === butActor && manActor === butTarget && !mafiaHitBut);
    if (killedOnlyByGuestManiac) {
      lines.push({
        text: `Ночная бабочка (${pName(butActor)}) пришла к Маньяку (${pName(butTarget)}), который выбрал её целью - Бабочка погибла, но её алиби всё равно действует на него днём!`,
        color: "white",
      });
      publicLines.push({
        text: `Ночная бабочка забрала ${pName(butTarget)} (алиби действует днём)`,
        color: "white",
      });
    } else if (killedSet.has(butActor)) {
      if (butTarget !== butActor) {
        killedSet.add(butTarget);
        lines.push({
          text: `Ночная бабочка (${pName(butActor)}) забрала игрока ${pNameRole(butTarget)}, поэтому гость погиб вместе с ней`,
          color: "red",
        });
        publicLines.push({
          text: `Ночная бабочка забрала ${pName(butTarget)} - игрок погиб вместе с ней`,
          color: "red",
        });
      }
    } else if (!butterflySaved) {
      lines.push({
        text: `Ночная бабочка (${pName(butActor)}) провела ночь с игроком ${pNameRole(butTarget)}`,
        color: "white",
      });
      publicLines.push({
        text: `Ночная бабочка забрала ${pName(butTarget)}`,
        color: "white",
      });
    }
  }

  // 5. Комиссар (только в полную сводку ведущего / призраков)
  if (commTarget && commActor) {
    if (commBlocked) {
      lines.push({
        text: `Комиссар (${pName(commActor)}) хотел проверить игрока ${pNameRole(commTarget)}, но Ночная бабочка (${pName(butActor)}) отвлекла его - проверка не состоялась`,
        color: "gray",
      });
    } else {
      const isMaf = players[commTarget]?.role === "mafia";
      lines.push({
        text: `Этой ночью комиссар (${pName(commActor)}) проверил игрока ${pNameRole(commTarget)} - он ${isMaf ? "оказался мафией" : "не оказался мафией"}`,
        color: isMaf ? "bright_green" : "gray",
      });
    }
  }

  killedSet.forEach((kid) => {
    if (players[kid]) {
      players[kid].alive = false;
      players[kid].elimNote = `Ночь ${room.nightNumber || 1}`;
    }
  });

  const revealMode = room.revealOnElimination || "choice";
  const nextRevealed = { ...(room.revealedRoles || {}) };
  if (revealMode === "auto") {
    killedSet.forEach((kid) => {
      if (players[kid]?.role) nextRevealed[kid] = players[kid].role;
    });
  }

  const alibiId = butTarget && players[butTarget]?.alive ? butTarget : "";
  const classicPublicLines = [];
  if (killedSet.size === 0) {
    classicPublicLines.push({ text: "Этой ночью никто не погиб", color: "white" });
  } else {
    const deadNames = [...killedSet].map((kid) => pName(kid)).filter(Boolean);
    const prefix = deadNames.length === 1 ? "Этой ночью погиб(ла)" : "Этой ночью погибли";
    classicPublicLines.push({ text: `${prefix}: ${deadNames.join(", ")}`, color: "red" });
  }
  if (hasBut && butTarget) {
    const butLine = publicLines.find((l) => String(l.text || "").startsWith("Ночная бабочка забрала "));
    if (butLine) {
      classicPublicLines.push(butLine);
    } else if (players[butTarget]?.alive) {
      classicPublicLines.push({ text: `Ночная бабочка забрала ${pName(butTarget)}`, color: "white" });
    }
  }
  const finalPublicLines = classicPublicLines;
  const prevHistory = Array.isArray(room.history) ? room.history : [];
  const nextRoom = {
    ...room,
    phase: "NIGHT_SUMMARY",
    players,
    revealedRoles: nextRevealed,
    activeNightRole: "",
    pendingTargets: {},
    confirmedTargets: {},
    lastDoctorTarget: docBlocked ? "" : docTarget,
    lastButterflyTarget: butTarget,
    alibiPlayerId: alibiId,
    history: [...prevHistory, { nightNumber: room.nightNumber, lines, publicLines: finalPublicLines, killedIds: [...killedSet], butterflyGuestId: hasBut ? butTarget : "" }],
    updatedAt: Date.now(),
  };
  return checkWinner(nextRoom);
}

function buildVotingQueue(room) {
  return Object.values(room.players || {})
    .filter((p) => p.alive && p.id !== room.moderatorId && p.role !== "host_mod" && p.id !== room.alibiPlayerId)
    .sort((a, b) => (a.name || "").localeCompare(b.name || "", "ru"))
    .map((p) => p.id);
}

function canPlayerSkipVote(room, playerId) {
  const nominees = room?.nominees || [];
  if (nominees.length === 1 && nominees[0] === playerId) return true;
  if ((room?.skipGrantedIds || []).includes(playerId)) return true;
  if (room?.isRevote) return false;
  if ((room?.skipCooldownIds || []).includes(playerId)) return false;
  return true;
}

function resolveDayVotes(room) {
  const votes = room.dayVotes || {};
  const nominees = room.nominees || [];
  const grantedSet = new Set(room.skipGrantedIds || []);
  const nextSkipSet = new Set(room.skipCooldownIds || []);
  Object.entries(votes).forEach(([voterId, v]) => {
    if (v === "SKIP") {
      const onlySelf = nominees.length === 1 && nominees[0] === voterId;
      if (grantedSet.has(voterId) || onlySelf) nextSkipSet.delete(voterId);
      else nextSkipSet.add(voterId);
    } else {
      nextSkipSet.delete(voterId);
    }
  });
  const nextSkipCooldownIds = [...nextSkipSet];

  let skipCount = 0;
  const counts = {};
  Object.values(votes).forEach((v) => {
    if (v === "SKIP") skipCount++;
    else counts[v] = (counts[v] || 0) + 1;
  });
  const entries = Object.entries(counts);
  if (!entries.length) {
    return {
      ...room,
      phase: "DAY_DONE",
      exiledPlayerId: "",
      tieCandidates: [],
      isRevote: false,
      skipCooldownIds: nextSkipCooldownIds,
      skipGrantedIds: [],
      dayBanner: "Игроки пропустили голосование - никто не изгнан.",
      updatedAt: Date.now(),
    };
  }
  const maxVotes = Math.max(...entries.map((e) => e[1]));
  const leaders = entries.filter((e) => e[1] === maxVotes).map((e) => e[0]);

  if (skipCount >= maxVotes) {
    return {
      ...room,
      phase: "DAY_DONE",
      exiledPlayerId: "",
      tieCandidates: [],
      isRevote: false,
      skipCooldownIds: nextSkipCooldownIds,
      skipGrantedIds: [],
      dayBanner: `Большинство проголосовало «Пропустить» (${skipCount} против ${maxVotes}) - никто не изгнан.`,
      updatedAt: Date.now(),
    };
  }
  if (leaders.length > 1) {
    const names = leaders.map((id) => room.players?.[id]?.name || "?").join(", ");
    return {
      ...room,
      phase: "VOTE_TIE",
      exiledPlayerId: "",
      tieCandidates: leaders,
      isRevote: false,
      skipCooldownIds: nextSkipCooldownIds,
      skipGrantedIds: [],
      dayBanner: `Ничья по голосам (${names} - по ${maxVotes}). Никто не выбывает, либо ведущий может провести переголосование.`,
      updatedAt: Date.now(),
    };
  }
  const exiledId = leaders[0];
  const players = { ...(room.players || {}) };
  if (players[exiledId]) players[exiledId] = { ...players[exiledId], alive: false, elimNote: `День ${room.dayNumber || 1}` };
  const exiledName = players[exiledId]?.name || "?";
  const revealMode = room.revealOnElimination || "choice";
  if (revealMode === "auto") {
    const rev = { ...(room.revealedRoles || {}) };
    if (players[exiledId]?.role) rev[exiledId] = players[exiledId].role;
    return checkWinner({
      ...room,
      phase: "DAY_DONE",
      players,
      revealedRoles: rev,
      exiledPlayerId: exiledId,
      tieCandidates: [],
      isRevote: false,
      skipCooldownIds: nextSkipCooldownIds,
      skipGrantedIds: [],
      dayBanner: `По итогам голосования город изгоняет игрока ${exiledName} (${maxVotes} гол.).`,
      updatedAt: Date.now(),
    });
  }
  if (revealMode === "never") {
    return checkWinner({
      ...room,
      phase: "DAY_DONE",
      players,
      exiledPlayerId: exiledId,
      tieCandidates: [],
      isRevote: false,
      skipCooldownIds: nextSkipCooldownIds,
      skipGrantedIds: [],
      dayBanner: `По итогам голосования город изгоняет игрока ${exiledName} (${maxVotes} гол.). Роль остаётся скрытой.`,
      updatedAt: Date.now(),
    });
  }
  return {
    ...room,
    phase: "EXILE_CHOICE",
    players,
    exiledPlayerId: exiledId,
    tieCandidates: [],
    isRevote: false,
    skipCooldownIds: nextSkipCooldownIds,
    skipGrantedIds: [],
    dayBanner: `По итогам голосования город изгоняет игрока ${exiledName} (${maxVotes} гол.).`,
    updatedAt: Date.now(),
  };
}

function summaryLineHex(c) {
  const light = document.body.classList.contains("theme-light");
  switch (c) {
    case "bright_green": return light ? "#15803d" : "#4ade80";
    case "green": return light ? "#16a34a" : "#2ecc71";
    case "red": return light ? "#c62828" : "#ff4d5a";
    case "gray": return light ? "#64748b" : "#9a9aaa";
    default: return "var(--text)";
  }
}

export const mafiaState = {
  room: null,
  myId: "",
  error: "",
  loading: false,
  showJoinBox: false,
  joinCode: "",
  copiedCode: false,
  pollTimer: null,
  pollActive: false,
  inFlightWrites: 0,
  writeEpoch: 0,
  manualMode: false,
  manualAssignments: {},
  chatDraft: "",
  keepChatFocus: false,
  notebookMarks: {},
  awardedNights: {},
  autoLoopTimer: null,
  autoLastTickMs: 0,
  autoLastAnnounceKey: "",
  autoLastRepeatNonce: 0,
  autoLastNightRole: "",
  autoAdvancingKey: "",
  autoAdvancingAtMs: 0,
  autoAudioQueue: [],
  autoAudioPlaying: false,
  autoCurrentAudio: null,
  autoAudioEndedAtMs: 0,
  autoPreloaded: false,
  bgmAudio: null,
  bgmTrackKey: "",
};

const PRELOAD_CLIPS = [
  "night_falls", "butterfly_wake", "butterfly_sleep", "mafia_wake", "mafia_sleep",
  "maniac_wake", "maniac_sleep", "doctor_wake", "doctor_sleep", "commissar_wake", "commissar_sleep",
  "day_falls", "day_peaceful", "discussion_start", "nomination_start", "voting_start", "revote_start",
  "tpl_nom_turn", "tpl_vote_turn", "tpl_exiled", "tpl_mafia_killed", "tpl_maniac_killed",
];

function preloadAutoVoiceClips() {
  if (mafiaState.autoPreloaded) return;
  mafiaState.autoPreloaded = true;
  PRELOAD_CLIPS.forEach((name) => {
    try {
      const a = new Audio(`assets/mafia_voice/${name}.m4a?v=156`);
      a.preload = "auto";
    } catch {}
  });
}

// ============================================================
// MAFIA AUTO-HOST: NARRATOR AUDIO QUEUE + RUSSIAN TTS + BGM + TIMERS
// ============================================================
function russianPlural(n, one, few, many) {
  const abs = Math.abs(Number(n) || 0) % 100;
  const n1 = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (n1 > 1 && n1 < 5) return few;
  if (n1 === 1) return one;
  return many;
}

function cleanSpeechText(raw) {
  let s = String(raw || "");
  // Убираем эмодзи и декоративные символы
  s = s.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ");
  // Раскрываем сокращения, чтобы TTS не читал "(2 гол.)" как "2 голландского"
  s = s.replace(/\(?\s*(\d+)\s*гол\.?\s*\)?/gi, (_, num) => ` — ${num} ${russianPlural(num, "голос", "голоса", "голосов")}`);
  s = s.replace(/(\d+)\s*сек\.?/gi, (_, num) => `${num} ${russianPlural(num, "секунда", "секунды", "секунд")}`);
  s = s.replace(/(\d+)\s*мин\.?/gi, (_, num) => `${num} ${russianPlural(num, "минута", "минуты", "минут")}`);
  s = s.replace(/\b1-ю\b/gi, "первую").replace(/\b2-ю\b/gi, "вторую").replace(/\b3-ю\b/gi, "третью");
  s = s.replace(/\b1-й\b/gi, "первой").replace(/\b2-й\b/gi, "второй").replace(/\b3-й\b/gi, "третьей");
  s = s.replace(/[()[\]]/g, " ").replace(/\s+/g, " ").trim();
  return s;
}

let _mafiaVisBound = false;
function ensureMafiaVisibilityAudioHook() {
  if (_mafiaVisBound || typeof document === "undefined") return;
  _mafiaVisBound = true;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (mafiaState.bgmAudio) {
        try { mafiaState.bgmAudio.pause(); } catch {}
      }
      if (mafiaState.autoCurrentAudio) {
        try { mafiaState.autoCurrentAudio.pause(); } catch {}
      }
    } else {
      if (mafiaState.room && deps?.getRoute?.() === "mafia_room") {
        syncMafiaPhaseBgm(mafiaState.room);
      }
      if (mafiaState.autoCurrentAudio && mafiaState.autoCurrentAudio.paused && mafiaState.autoAudioPlaying) {
        try { mafiaState.autoCurrentAudio.play().catch(() => {}); } catch {}
      }
    }
  });
}

function stopMafiaBgm() {
  if (mafiaState.bgmAudio) {
    try { mafiaState.bgmAudio.pause(); } catch {}
    mafiaState.bgmAudio = null;
  }
  mafiaState.bgmTrackKey = "";
}

function updateMafiaBgmVolume() {
  if (!mafiaState.bgmAudio) return;
  mafiaState.bgmAudio.volume = mafiaState.autoAudioPlaying ? 0.11 : 0.28;
}

function syncMafiaPhaseBgm(r) {
  ensureMafiaVisibilityAudioHook();
  if (!r || !isSoundEnabled() || deps?.getRoute?.() !== "mafia_room" || document.hidden) {
    if (!r || !isSoundEnabled() || deps?.getRoute?.() !== "mafia_room") stopMafiaBgm();
    return;
  }
  // В режиме Автоведущего музыка играет только на устройстве автоведущего (без эха по комнате)
  if (r.autoModEnabled && r.moderatorId !== mafiaState.myId) {
    stopMafiaBgm();
    return;
  }
  let track = "";
  if (r.phase === "NIGHT") track = "mafia_bgm_night";
  else if (r.phase === "NIGHT_SUMMARY") track = "mafia_bgm_summary";
  else if (r.phase === "DAY") track = "mafia_bgm_day";
  else if (r.phase === "NOMINATION" || r.phase === "VOTING" || r.phase === "VOTE_TIE") track = "mafia_bgm_voting";

  if (!track) {
    stopMafiaBgm();
    return;
  }
  if (mafiaState.bgmTrackKey === track && mafiaState.bgmAudio) {
    updateMafiaBgmVolume();
    if (mafiaState.bgmAudio.paused) mafiaState.bgmAudio.play().catch(() => {});
    return;
  }
  stopMafiaBgm();
  try {
    const a = new Audio(`assets/mafia_bgm/${track}.m4a?v=123`);
    a.loop = true;
    a.volume = mafiaState.autoAudioPlaying ? 0.11 : 0.28;
    mafiaState.bgmAudio = a;
    mafiaState.bgmTrackKey = track;
    a.play().catch(() => {});
  } catch {}
}

const _nativeTtsPending = new Map();
if (typeof window !== "undefined") {
  window.__VARIETY_TTS_DONE__ = (reqId) => {
    const fn = _nativeTtsPending.get(reqId);
    if (fn) {
      _nativeTtsPending.delete(reqId);
      fn();
    }
  };
}

function stopAutoNarratorAudio() {
  mafiaState.autoAudioQueue = [];
  mafiaState.autoAudioPlaying = false;
  if (mafiaState.autoCurrentAudio) {
    try { mafiaState.autoCurrentAudio.pause(); } catch {}
    mafiaState.autoCurrentAudio = null;
  }
  _nativeTtsPending.clear();
  try {
    if (window.AndroidBridge && typeof window.AndroidBridge.stopTts === "function") {
      window.AndroidBridge.stopTts();
    }
  } catch {}
  try {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  } catch {}
  updateMafiaBgmVolume();
}

function drainAutoAudioQueue() {
  if (mafiaState.autoAudioPlaying) return;
  const item = mafiaState.autoAudioQueue.shift();
  if (!item) {
    mafiaState.autoAudioEndedAtMs = Date.now();
    updateMafiaBgmVolume();
    return;
  }
  mafiaState.autoAudioPlaying = true;
  updateMafiaBgmVolume();
  const done = () => {
    mafiaState.autoCurrentAudio = null;
    mafiaState.autoAudioPlaying = false;
    if (mafiaState.autoAudioQueue.length === 0) {
      mafiaState.autoAudioEndedAtMs = Date.now();
      updateMafiaBgmVolume();
    }
    setTimeout(drainAutoAudioQueue, 40);
  };
  if (item.type === "pause") {
    setTimeout(done, item.ms || 200);
    return;
  }
  if (item.type === "clip" || item.type === "name") {
    try {
      const url = item.type === "name"
        ? `assets/mafia_voice/names/${item.name}.m4a?v=156`
        : `assets/mafia_voice/${item.name}.m4a?v=156`;
      const a = new Audio(url);
      a.volume = 0.98;
      mafiaState.autoCurrentAudio = a;
      let finished = false;
      const safeDone = () => {
        if (finished) return;
        finished = true;
        done();
      };
      a.onended = safeDone;
      a.onerror = safeDone;
      setTimeout(safeDone, 12000);
      const p = a.play();
      if (p && typeof p.catch === "function") p.catch(safeDone);
    } catch {
      done();
    }
    return;
  }
  if (item.type === "tts") {
    try {
      const spokenText = cleanSpeechText(item.text);
      if (!spokenText) {
        done();
        return;
      }
      // На Android APK используем нативный TextToSpeech (в WebView speechSynthesis часто отсутствует или немой)
      if (window.AndroidBridge && typeof window.AndroidBridge.speakRu === "function") {
        const reqId = "mtts_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
        let finished = false;
        const safeDone = () => {
          if (finished) return;
          finished = true;
          _nativeTtsPending.delete(reqId);
          done();
        };
        _nativeTtsPending.set(reqId, safeDone);
        const started = window.AndroidBridge.speakRu(spokenText, 0.96, 0.82, reqId);
        if (started) {
          setTimeout(safeDone, Math.max(4500, spokenText.length * 140));
          return;
        }
        _nativeTtsPending.delete(reqId);
      }
      if (!window.speechSynthesis) {
        done();
        return;
      }
      const voices = window.speechSynthesis.getVoices?.() || [];
      const u = new SpeechSynthesisUtterance(spokenText);
      u.lang = "ru-RU";
      u.rate = 0.96;
      u.pitch = 0.78;
      const ruVoice = voices.find((v) => /ru/i.test(v.lang) && /yuri|dmitry|pavel|ruslan|google/i.test(v.name)) || voices.find((v) => /ru/i.test(v.lang));
      if (ruVoice) u.voice = ruVoice;
      let finished = false;
      const safeDone = () => {
        if (finished) return;
        finished = true;
        done();
      };
      u.onend = safeDone;
      u.onerror = safeDone;
      setTimeout(safeDone, Math.max(4500, spokenText.length * 130));
      window.speechSynthesis.speak(u);
    } catch {
      done();
    }
    return;
  }
  done();
}

function enqueueAutoAudio(items, interrupt = true) {
  if (interrupt) stopAutoNarratorAudio();
  mafiaState.autoAudioQueue.push(...items);
  drainAutoAudioQueue();
}

function playerVoiceName(pl) {
  if (!pl) return "";
  const vn = String(pl.voiceName || "").trim();
  return vn || String(pl.name || "").trim();
}

function resolveVoiceFromNick(room, nick) {
  const clean = String(nick || "").trim();
  if (!clean || !room?.players) return clean;
  const found = Object.values(room.players).find((p) => p && String(p.name || "").trim() === clean);
  return found ? playerVoiceName(found) : clean;
}

function pushVoiceName(items, rawName) {
  const key = resolveVoiceNameKey(rawName);
  if (key) items.push({ type: "name", name: key });
  else if (rawName) items.push({ type: "tts", text: rawName });
}

function pushSummaryLineAudio(items, rawLine, room = null) {
  const txt = String(rawLine || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ").replace(/\s+/g, " ").trim();
  if (!txt) return;
  const rules = [
    [/Мафия\s+(?:убила|выбрала|атаковала)\s+(?:игрока\s+)?(.+?)(?:[.!]|$)/i, "tpl_mafia_killed"],
    [/Маньяк\s+(?:убил|атаковал)\s+(?:игрока\s+)?(.+?)(?:[.!]|$)/i, "tpl_maniac_killed"],
    [/Доктор\s+(?:спас|вылечил)\s+(?:игрока\s+)?(.+?)(?:[.!]|$)/i, "tpl_doctor_saved"],
    [/Ночная бабочка\s+(?:забрала|провела ночь с)\s+(?:игроком\s+|игрока\s+)?(.+?)(?:[.!]|$)/i, "tpl_butterfly_took"],
  ];
  for (const [re, tpl] of rules) {
    const m = txt.match(re);
    if (m && m[1]) {
      const targetName = resolveVoiceFromNick(room, m[1].trim());
      items.push({ type: "clip", name: tpl });
      pushVoiceName(items, targetName);
      items.push({ type: "pause", ms: 260 });
      return;
    }
  }
  items.push({ type: "tts", text: txt });
}

function buildAutoAnnounceItems(r, prevNightRole = "") {
  const items = [];
  if (r.phase === "NIGHT") {
    if (prevNightRole && prevNightRole !== r.activeNightRole) {
      items.push({ type: "clip", name: `${prevNightRole}_sleep` });
      items.push({ type: "pause", ms: 160 });
    } else if (!prevNightRole) {
      items.push({ type: "clip", name: "night_falls" });
      items.push({ type: "pause", ms: 180 });
    }
    if (r.activeNightRole) {
      items.push({ type: "clip", name: `${r.activeNightRole}_wake` });
    }
  } else if (r.phase === "NIGHT_SUMMARY") {
    if (prevNightRole) {
      items.push({ type: "clip", name: `${prevNightRole}_sleep` });
      items.push({ type: "pause", ms: 400 });
    }
    items.push({ type: "clip", name: "day_falls" });
    const latest = (r.history || [])[(r.history || []).length - 1];
    const killedNames = (latest?.killedIds || []).map((id) => playerVoiceName(r.players?.[id])).filter(Boolean);
    if (!killedNames.length) {
      items.push({ type: "clip", name: "day_peaceful" });
    } else {
      items.push({ type: "clip", name: "tpl_died_tonight" });
      killedNames.forEach((nm) => {
        pushVoiceName(items, nm);
        items.push({ type: "pause", ms: 200 });
      });
    }
    const butGuestId = latest?.butterflyGuestId || "";
    const butGuestName = butGuestId ? playerVoiceName(r.players?.[butGuestId]) : "";
    if (butGuestName) {
      items.push({ type: "pause", ms: 220 });
      items.push({ type: "clip", name: "tpl_butterfly_took" });
      pushVoiceName(items, butGuestName);
    }
  } else if (r.phase === "DAY") {
    items.push({ type: "clip", name: "discussion_start" });
  } else if (r.phase === "NOMINATION") {
    const q = r.turnQueue || [];
    const curName = playerVoiceName(r.players?.[q[r.turnIndex || 0]]);
    if ((r.turnIndex || 0) === 0) items.push({ type: "clip", name: "nomination_start" });
    if (curName) {
      items.push({ type: "clip", name: "tpl_nom_turn" });
      pushVoiceName(items, curName);
    }
  } else if (r.phase === "VOTING") {
    const q = r.turnQueue || [];
    const curName = playerVoiceName(r.players?.[q[r.turnIndex || 0]]);
    if ((r.turnIndex || 0) === 0) {
      items.push({ type: "clip", name: r.isRevote ? "revote_start" : "voting_start" });
    }
    if (curName) {
      items.push({ type: "clip", name: "tpl_vote_turn" });
      pushVoiceName(items, curName);
    }
  } else if (r.phase === "VOTE_TIE") {
    items.push({ type: "clip", name: "revote_start" });
  } else if (r.phase === "EXILE_CHOICE" || r.phase === "DAY_DONE") {
    const exiled = r.exiledPlayerId ? r.players?.[r.exiledPlayerId] : null;
    if (exiled?.name) {
      items.push({ type: "clip", name: "tpl_exiled" });
      pushVoiceName(items, playerVoiceName(exiled));
      if (r.phase === "DAY_DONE" && !r.revealedRoles?.[exiled.id]) {
        items.push({ type: "pause", ms: 240 });
        items.push({ type: "clip", name: "tpl_role_hidden" });
      }
    } else if (r.dayBanner) {
      items.push({ type: "tts", text: r.dayBanner });
    }
  } else if (r.phase === "FINISHED") {
    const w = r.winner || "draw";
    items.push({ type: "clip", name: `game_over_${["civilians", "mafia", "maniac", "draw"].includes(w) ? w : "draw"}` });
  }
  return items;
}

function autoPhaseStateKey(r) {
  if (!r) return "";
  return `${r.phase}|n${r.nightNumber || 0}|r${r.activeNightRole || ""}|d${r.dayNumber || 0}|t${r.turnIndex || 0}|rv${r.isRevote ? 1 : 0}`;
}

function stampAutoTimer(nextRoom, prevRoom) {
  if (!nextRoom || !nextRoom.autoModEnabled) return nextRoom;
  const prevKey = autoPhaseStateKey(prevRoom);
  const nextKey = autoPhaseStateKey(nextRoom);
  if (prevRoom && prevKey === nextKey) return nextRoom;

  const now = Date.now();
  const pauseSec = Math.max(1, Math.min(30, Number(nextRoom.autoPauseBetweenSec || 4)));
  let room = { ...nextRoom, autoTimerPaused: false, autoTimerRemainingMs: 0, autoFakeEndMs: 0 };

  if (room.phase === "NIGHT") {
    // Пропускаем выбывшие роли, если имитация выключена или роль уже вскрылась
    let role = room.activeNightRole;
    const playersArr = Object.values(room.players || {});
    while (role) {
      const rolePlayers = playersArr.filter((p) => p.role === role);
      const hasAlive = rolePlayers.some((p) => p.alive);
      if (hasAlive) break;
      const hasUnrevealedDead = rolePlayers.some((p) => !p.alive && !room.revealedRoles?.[p.id]);
      if (room.autoFakeDeadRoleTurns !== false && hasUnrevealedDead) {
        const nightSec = Math.max(5, Math.min(180, Number(room.autoNightSec || 30)));
        const maxFake = Math.min(30, nightSec);
        const minFake = Math.min(5, maxFake);
        const fakeSec = minFake + Math.floor(Math.random() * (maxFake - minFake + 1));
        room.activeNightRole = role;
        room.autoTimerTotalSec = nightSec;
        room.autoTimerEndMs = now + nightSec * 1000;
        room.autoFakeEndMs = now + fakeSec * 1000;
        return room;
      }
      role = nextAliveNightRole(room, role);
    }
    if (!role) {
      room = resolveNight({ ...room, activeNightRole: "" });
      const latest = (room.history || [])[(room.history || []).length - 1];
      const chars = (latest?.publicLines || []).reduce((acc, l) => acc + String(l.text || "").length, 0);
      const sumSec = Math.max(18, pauseSec + 10 + Math.ceil(chars / 9));
      return { ...room, autoTimerPaused: false, autoTimerRemainingMs: 0, autoFakeEndMs: 0, autoTimerTotalSec: sumSec, autoTimerEndMs: now + sumSec * 1000 };
    }
    const nightSec = Math.max(5, Math.min(180, Number(room.autoNightSec || 30)));
    room.activeNightRole = role;
    room.autoTimerTotalSec = nightSec;
    room.autoTimerEndMs = now + nightSec * 1000;
    room.autoFakeEndMs = 0;
    return room;
  }

  let durSec = 0;
  if (room.phase === "ROLE_REVEAL") durSec = Math.max(room.autoLaunchGrace ? 15 : 10, pauseSec + (room.autoLaunchGrace ? 11 : 6));
  else if (room.phase === "NIGHT_SUMMARY") {
    const latest = (room.history || [])[(room.history || []).length - 1];
    const chars = (latest?.publicLines || []).reduce((acc, l) => acc + String(l.text || "").length, 0);
    durSec = Math.max(18, pauseSec + 10 + Math.ceil(chars / 9));
  }
  else if (room.phase === "DAY") durSec = Math.max(10, Math.min(600, Number(room.autoDayDiscussSec || 60)));
  else if (room.phase === "NOMINATION") durSec = Math.max(10, Math.min(300, Number(room.autoNominationSec || 45)));
  else if (room.phase === "VOTING") durSec = Math.max(10, Math.min(300, Number(room.autoVotingSec || 30)));
  else if (room.phase === "VOTE_TIE") durSec = Math.max(4, pauseSec);
  else if (room.phase === "EXILE_CHOICE") durSec = Math.min(20, Math.max(10, Number(room.autoVotingSec || 20)));
  else if (room.phase === "DAY_DONE") durSec = Math.max(4, pauseSec);

  room.autoTimerTotalSec = durSec;
  room.autoTimerEndMs = durSec > 0 ? now + durSec * 1000 : 0;
  return room;
}

function getAutoRemainingMs(r) {
  if (!r || !r.autoModEnabled) return 0;
  if (r.autoTimerPaused) return Math.max(0, Number(r.autoTimerRemainingMs || 0));
  if (!r.autoTimerEndMs) return 0;
  return Math.max(0, Number(r.autoTimerEndMs) - Date.now());
}

async function toggleAutoTimerPause() {
  const r = mafiaState.room;
  if (!r || !r.autoModEnabled) return;
  if (r.autoTimerPaused) {
    const rem = Math.max(2000, Number(r.autoTimerRemainingMs || 5000));
    const now = Date.now();
    const nextFake = r.autoFakeEndMs > 0 ? now + Math.min(rem, 12000) : 0;
    await patchMafiaRoom({
      autoTimerPaused: false,
      autoTimerEndMs: now + rem,
      autoTimerRemainingMs: 0,
      autoFakeEndMs: nextFake,
    });
  } else {
    const rem = Math.max(1000, getAutoRemainingMs(r));
    await patchMafiaRoom({
      autoTimerPaused: true,
      autoTimerRemainingMs: rem,
      autoTimerEndMs: 0,
    });
  }
}

async function addAutoTimerSeconds(extraSec = 15) {
  const r = mafiaState.room;
  if (!r || !r.autoModEnabled) return;
  if (r.autoTimerPaused) {
    await patchMafiaRoom({
      autoTimerRemainingMs: Number(r.autoTimerRemainingMs || 0) + extraSec * 1000,
      autoTimerTotalSec: Number(r.autoTimerTotalSec || 30) + extraSec,
    });
  } else if (r.autoTimerEndMs) {
    await patchMafiaRoom({
      autoTimerEndMs: Math.max(Date.now(), Number(r.autoTimerEndMs)) + extraSec * 1000,
      autoTimerTotalSec: Number(r.autoTimerTotalSec || 30) + extraSec,
    });
  }
}

async function resetAutoTimer() {
  const r = mafiaState.room;
  if (!r || !r.autoModEnabled) return;
  const sec = Math.max(5, Number(r.autoTimerTotalSec || 30));
  await patchMafiaRoom({
    autoTimerPaused: false,
    autoTimerRemainingMs: 0,
    autoTimerEndMs: Date.now() + sec * 1000,
  });
}

function advanceAutoModPhase(r) {
  if (!r || !r.autoModEnabled) return;
  if (r.phase === "ROLE_REVEAL" || r.phase === "DAY_DONE") {
    const nextN = (r.nightNumber || 0) + 1;
    const first = nextAliveNightRole(r, null);
    const base = {
      ...r,
      phase: "NIGHT",
      nightNumber: nextN,
      activeNightRole: first,
      pendingTargets: {},
      confirmedTargets: {},
      nightCommissarActor: "",
      nightCommissarTarget: "",
      nightCommissarIsMafia: false,
      nightMafiaActors: [],
      nightMafiaTarget: "",
      nightDoctorActor: "",
      nightDoctorTarget: "",
      nightButterflyActor: "",
      nightButterflyTarget: "",
      nightManiacActor: "",
      nightManiacTarget: "",
      lastActionFeedback: {},
      lastActionColor: {},
      exiledPlayerId: "",
      dayBanner: "",
      updatedAt: Date.now(),
    };
    putMafiaRoom(first ? base : resolveNight(base));
  } else if (r.phase === "NIGHT") {
    const nr = nextAliveNightRole(r, r.activeNightRole);
    const nextRoom = nr
      ? { ...r, activeNightRole: nr, pendingTargets: {}, confirmedTargets: {}, updatedAt: Date.now() }
      : resolveNight(r);
    putMafiaRoom(nextRoom);
  } else if (r.phase === "NIGHT_SUMMARY") {
    putMafiaRoom({
      ...r,
      phase: "DAY",
      dayNumber: (r.dayNumber || 0) + 1,
      nominees: [],
      dayVotes: {},
      tieCandidates: [],
      isRevote: false,
      skipGrantedIds: [],
      exiledPlayerId: "",
      dayBanner: "",
      updatedAt: Date.now(),
    });
  } else if (r.phase === "DAY") {
    const q = buildVotingQueue(r);
    if (!q.length) {
      putMafiaRoom({ ...r, phase: "DAY_DONE", dayBanner: "Нет игроков, которые могут голосовать.", updatedAt: Date.now() });
    } else {
      putMafiaRoom({ ...r, phase: "NOMINATION", turnQueue: q, turnIndex: 0, nominees: [], dayVotes: {}, tieCandidates: [], updatedAt: Date.now() });
    }
  } else if (r.phase === "NOMINATION") {
    const curNom = [...(r.nominees || [])];
    const nextIdx = (r.turnIndex || 0) + 1;
    if (nextIdx < (r.turnQueue || []).length) {
      putMafiaRoom({ ...r, nominees: curNom, turnIndex: nextIdx, updatedAt: Date.now() });
    } else if (!curNom.length) {
      putMafiaRoom({ ...r, phase: "DAY_DONE", nominees: [], dayBanner: "Никто не был выставлен на голосование - город засыпает.", updatedAt: Date.now() });
    } else {
      putMafiaRoom({ ...r, phase: "VOTING", nominees: curNom, turnIndex: 0, dayVotes: {}, isRevote: false, skipGrantedIds: [], updatedAt: Date.now() });
    }
  } else if (r.phase === "VOTING") {
    const nextIdx = (r.turnIndex || 0) + 1;
    if (nextIdx < (r.turnQueue || []).length) {
      putMafiaRoom({ ...r, turnIndex: nextIdx, updatedAt: Date.now() });
    } else {
      putMafiaRoom(resolveDayVotes(r));
    }
  } else if (r.phase === "VOTE_TIE") {
    const q = buildVotingQueue(r);
    putMafiaRoom({
      ...r,
      phase: "VOTING",
      nominees: (r.tieCandidates || []).length ? r.tieCandidates : r.nominees || [],
      turnQueue: q,
      turnIndex: 0,
      dayVotes: {},
      tieCandidates: [],
      isRevote: true,
      skipGrantedIds: [],
      updatedAt: Date.now(),
    });
  } else if (r.phase === "EXILE_CHOICE") {
    putMafiaRoom(checkWinner({ ...r, phase: "DAY_DONE", updatedAt: Date.now() }));
  }
}

function stopAutoModLoop() {
  if (mafiaState.autoLoopTimer) {
    clearInterval(mafiaState.autoLoopTimer);
    mafiaState.autoLoopTimer = null;
  }
  stopAutoNarratorAudio();
  stopMafiaBgm();
}

function syncAutoModLoop() {
  const r = mafiaState.room;
  syncMafiaPhaseBgm(r);
  if (!r || !r.autoModEnabled || deps?.getRoute?.() !== "mafia_room") {
    if (mafiaState.autoLoopTimer) {
      clearInterval(mafiaState.autoLoopTimer);
      mafiaState.autoLoopTimer = null;
    }
    stopAutoNarratorAudio();
    return;
  }
  const isAutoModDevice = r.moderatorId === mafiaState.myId;
  const key = autoPhaseStateKey(r);

  // Озвучиваем смену фазы/роли/хода ТОЛЬКО на устройстве автоведущего
  if (isAutoModDevice) preloadAutoVoiceClips();
  if (isAutoModDevice && r.phase !== "LOBBY") {
    const repeatChanged = Number(r.autoRepeatNonce || 0) !== mafiaState.autoLastRepeatNonce;
    if (key !== mafiaState.autoLastAnnounceKey || repeatChanged) {
      const prevRole = repeatChanged ? "" : mafiaState.autoLastNightRole;
      mafiaState.autoLastAnnounceKey = key;
      mafiaState.autoLastRepeatNonce = Number(r.autoRepeatNonce || 0);
      mafiaState.autoLastNightRole = r.phase === "NIGHT" ? (r.activeNightRole || "") : "";
      const items = buildAutoAnnounceItems(r, prevRole);
      if (items.length) enqueueAutoAudio(items, true);
    }
  }

  if (mafiaState.autoLoopTimer) return;
  mafiaState.autoLoopTimer = setInterval(() => {
    const cur = mafiaState.room;
    if (!cur || !cur.autoModEnabled || deps?.getRoute?.() !== "mafia_room") {
      stopAutoModLoop();
      return;
    }
    const remMs = getAutoRemainingMs(cur);
    const remSec = Math.ceil(remMs / 1000);
    const totalSec = Math.max(1, Number(cur.autoTimerTotalSec || 30));
    const pct = Math.max(0, Math.min(100, (remMs / (totalSec * 1000)) * 100));

    // Живое обновление DOM-таймера без полного перерендера
    const txtEl = document.getElementById("m-auto-timer-text");
    if (txtEl) {
      const mm = Math.floor(remSec / 60);
      const ss = String(remSec % 60).padStart(2, "0");
      txtEl.textContent = cur.autoTimerPaused ? `⏸ ПАУЗА (${mm}:${ss})` : `${mm}:${ss}`;
      txtEl.style.color = cur.autoTimerPaused ? "#f59e0b" : remSec <= 5 ? "#ff4d5a" : remSec <= 10 ? "#fb923c" : "var(--gold)";
    }
    const barEl = document.getElementById("m-auto-timer-bar");
    if (barEl) {
      barEl.style.width = `${pct.toFixed(1)}%`;
      barEl.style.background = cur.autoTimerPaused ? "#f59e0b" : remSec <= 5 ? "#ff4d5a" : remSec <= 10 ? "#fb923c" : "var(--gold)";
    }

    // Только устройство автоведущего тикает и автоматически переключает фазы
    if (cur.moderatorId !== mafiaState.myId) return;
    if (cur.autoTimerPaused || cur.phase === "LOBBY" || cur.phase === "FINISHED" || cur.phase === "MODERATOR_DECISION") return;
    if (mafiaState.inFlightWrites > 0) return;

    const now = Date.now();
    const tickPhases = ["NIGHT", "DAY", "NOMINATION", "VOTING", "EXILE_CHOICE"];
    if (tickPhases.includes(cur.phase) && remMs > 0) {
      const interval = remSec <= 5 ? 250 : remSec <= 10 ? 500 : 1000;
      const urgency = remSec <= 5 ? 2 : remSec <= 10 ? 1 : 0;
      if (now - mafiaState.autoLastTickMs >= interval) {
        mafiaState.autoLastTickMs = now;
        playTimerTick(urgency);
      }
    }

    const curKey = autoPhaseStateKey(cur);
    const speechActive = mafiaState.autoAudioPlaying || mafiaState.autoAudioQueue.length > 0;
    // Никогда не обрываем сводку ночи или объявление изгнания, пока диктор ещё говорит!
    if (speechActive && ["NIGHT_SUMMARY", "DAY_DONE", "VOTE_TIE"].includes(cur.phase)) return;
    const fakeHit = cur.phase === "NIGHT" && cur.autoFakeEndMs > 0 && now >= Number(cur.autoFakeEndMs);
    const summaryDoneHit = cur.phase === "NIGHT_SUMMARY" && !speechActive && mafiaState.autoAudioEndedAtMs > 0 && now - mafiaState.autoAudioEndedAtMs >= Math.max(1800, Number(cur.autoPauseBetweenSec || 4) * 500);
    const timerHit = cur.autoTimerEndMs > 0 && now >= Number(cur.autoTimerEndMs);
    const canAdvanceNow = mafiaState.autoAdvancingKey !== curKey || (now - Number(mafiaState.autoAdvancingAtMs || 0) >= 2600);
    if ((fakeHit || timerHit || summaryDoneHit) && canAdvanceNow) {
      mafiaState.autoAdvancingKey = curKey;
      mafiaState.autoAdvancingAtMs = now;
      if (timerHit && !fakeHit && tickPhases.includes(cur.phase)) {
        playTimerEndBell();
      }
      advanceAutoModPhase(cur);
    }
  }, 125);
}

let deps = null;
export function initMafiaModule(d) {
  deps = d;
}

function renderHostApp() {
  deps?.render?.();
}

function nextTs(prev) {
  return Math.max(Date.now(), (prev || 0) + 1);
}

function stopPoll() {
  mafiaState.pollActive = false;
  if (mafiaState.pollTimer) {
    clearTimeout(mafiaState.pollTimer);
    mafiaState.pollTimer = null;
  }
  stopAutoModLoop();
}

function handleMafiaPhaseAudio(prevPhase, nextRoom) {
  if (!nextRoom || prevPhase === nextRoom.phase) return;
  const awardNightAchievements = () => {
    const myId = mafiaState.myId;
    if (!nextRoom.nightNumber) return;
    const nKey = `${nextRoom.code}_n${nextRoom.nightNumber}`;
    if (mafiaState.awardedNights[nKey]) return;
    mafiaState.awardedNights[nKey] = true;
    if (
      nextRoom.nightNumber === 1 &&
      nextRoom.nightCommissarActor === myId &&
      nextRoom.nightCommissarIsMafia &&
      nextRoom.nightCommissarActor !== nextRoom.nightButterflyTarget
    ) {
      incrementAchievement("commissar_n1", 1);
    }
    const lastHist = Array.isArray(nextRoom.history) && nextRoom.history.length ? nextRoom.history[nextRoom.history.length - 1] : null;
    const docTargetSurvived = !(lastHist?.killedIds || []).includes(nextRoom.nightDoctorTarget);
    if (
      nextRoom.nightDoctorActor === myId &&
      nextRoom.nightDoctorTarget &&
      nextRoom.nightDoctorActor !== nextRoom.nightButterflyTarget &&
      docTargetSurvived &&
      (nextRoom.nightDoctorTarget === nextRoom.nightMafiaTarget || nextRoom.nightDoctorTarget === nextRoom.nightManiacTarget)
    ) {
      incrementAchievement("doctor_saves", 1);
    }
  };
  if (nextRoom.phase === "ROLE_REVEAL") {
    mafiaState.notebookMarks = {};
    mafiaState.awardedNights = {};
    deps?.playGameStart?.();
  } else if (nextRoom.phase === "NIGHT_SUMMARY") {
    awardNightAchievements();
  } else if (nextRoom.phase === "NIGHT" || nextRoom.phase === "DAY") {
    deps?.vibrateRoundStart?.();
  } else if (nextRoom.phase === "FINISHED") {
    awardNightAchievements();
    deps?.vibrateRoundEnd?.();
    const myId = mafiaState.myId;
    if (String(myId || "").startsWith("spec_")) return;
    const myRole = nextRoom.players?.[myId]?.role;
    const iAmMod = nextRoom.moderatorId === myId;
    const iWon =
      iAmMod
        ? true
        : nextRoom.winner === "mafia"
          ? myRole === "mafia"
          : nextRoom.winner === "maniac"
            ? myRole === "maniac"
            : nextRoom.winner === "civilians"
              ? myRole !== "mafia" && myRole !== "maniac"
              : false;
    recordMafiaResult(
      iAmMod ? "host_mod" : myRole,
      iWon,
      nextRoom.winner,
      Object.values(nextRoom.players || {}).map((p) => ({ name: p.name, role: p.role, alive: p.alive, elimNote: p.elimNote || "" }))
    );
    if (iWon) {
      deps?.playVictory?.();
      deps?.triggerVictoryConfetti?.();
    }
    else deps?.playDefeat?.();
  }
}

async function putMafiaRoom(room) {
  const prevRoom = mafiaState.room;
  const prevPhase = prevRoom?.phase;
  const withAuto = stampAutoTimer(room, prevRoom);
  const maxPrev = Math.max(withAuto.updatedAt || 0, prevRoom?.updatedAt || 0);
  const stamped = { ...withAuto, updatedAt: nextTs(maxPrev) };
  mafiaState.writeEpoch += 1;
  mafiaState.inFlightWrites += 1;
  mafiaState.room = stamped;
  handleMafiaPhaseAudio(prevPhase, stamped);
  renderHostApp();
  try {
    await fbReq("PUT", `/rooms/mafia_${stamped.code}.json`, stamped);
  } finally {
    mafiaState.inFlightWrites = Math.max(0, mafiaState.inFlightWrites - 1);
  }
}

async function patchMafiaRoom(patchObj) {
  const cur = mafiaState.room;
  if (!cur) return;
  const ts = nextTs(cur.updatedAt);
  const fullPatch = { ...patchObj, updatedAt: ts };
  mafiaState.writeEpoch += 1;
  mafiaState.inFlightWrites += 1;
  mafiaState.room = { ...cur, ...fullPatch };
  renderHostApp();
  try {
    await fbReq("PATCH", `/rooms/mafia_${cur.code}.json`, fullPatch);
  } finally {
    mafiaState.inFlightWrites = Math.max(0, mafiaState.inFlightWrites - 1);
  }
}

function startPoll(code) {
  stopPoll();
  mafiaState.pollActive = true;
  const tick = async () => {
    if (!mafiaState.pollActive || deps.getRoute() !== "mafia_room") {
      stopPoll();
      return;
    }
    if (mafiaState.inFlightWrites === 0) {
      const epochAtStart = mafiaState.writeEpoch;
      try {
        const latest = await fbReq("GET", `/rooms/mafia_${code}.json`);
        if (!mafiaState.pollActive || mafiaState.inFlightWrites > 0 || mafiaState.writeEpoch !== epochAtStart) {
          // Игнорируем ответ, если за время GET пошла наша запись - 0 откатов кадров!
        } else if (!latest) {
          stopPoll();
          clearActiveRoomSession("mafia", code);
          mafiaState.room = null;
          mafiaState.error = "Организатор закрыл комнату.";
          deps.setRoute("mafia_hub");
          renderHostApp();
          return;
        } else if (mafiaState.myId && !String(mafiaState.myId).startsWith("spec_") && mafiaState.myId !== latest.hostId && !latest.players?.[mafiaState.myId]) {
          stopPoll();
          clearActiveRoomSession("mafia", code);
          mafiaState.room = null;
          mafiaState.error = "Вы были исключены из комнаты организатором.";
          deps.setRoute("mafia_hub");
          renderHostApp();
          return;
        } else {
          const prev = mafiaState.room;
          // Защита от устаревших снимков: никогда не откатываемся на меньший updatedAt!
          if (!prev || (latest.updatedAt || 0) >= (prev.updatedAt || 0)) {
            const changed = !prev || JSON.stringify(prev) !== JSON.stringify(latest);
            if (prev && prev.phase !== latest.phase) {
              handleMafiaPhaseAudio(prev.phase, latest);
            }
            mafiaState.room = latest;
            if (changed) renderHostApp();
          }
          // Авто-возврат из ROLE_SETUP в LOBBY, если кто-то вышел и стало меньше 4 игроков
          if (latest.phase === "ROLE_SETUP" && latest.moderatorId === mafiaState.myId && Object.keys(latest.players || {}).length < 4) {
            putMafiaRoom({ ...latest, phase: "LOBBY", moderatorId: "", dayBanner: "Игроков стало меньше 4 - возврат в лобби." });
          }
        }
      } catch {}
    }
    if (mafiaState.pollActive) {
      mafiaState.pollTimer = setTimeout(tick, 900);
    }
  };
  mafiaState.pollTimer = setTimeout(tick, 900);
}

export async function mafiaCreateRoom(isPublic = false, opts = {}) {
  const user = getCurrentUser();
  if (!user) {
    deps.setRoute("profile");
    renderHostApp();
    return "";
  }
  const name = user.nick.trim();
  mafiaState.error = "";
  mafiaState.loading = true;
  renderHostApp();

  const pid = genId();
  const code = genCode();
  const s = opts.settings || {};
  const players = {
    [pid]: {
      id: pid,
      name,
      voiceName: String(user.realName || "").trim(),
      userId: String(user.id),
      avatarType: user.avatarType || "default",
      avatarValue: user.avatarValue || "real_01.jpg",
      selectedFrame: user.selectedFrame || "default",
      isHost: true,
      role: "",
      alive: true,
    },
  };
  let mappedAutoModId = "";
  const wantAutoUid = String(s.mafiaAutoModId || "");
  if (wantAutoUid && wantAutoUid === String(user.id)) mappedAutoModId = pid;
  if (Array.isArray(opts.seedPlayers)) {
    for (const sp of opts.seedPlayers) {
      const suid = String(sp.userId || sp.id || "");
      if (!suid || suid === String(user.id)) continue;
      const spid = genId();
      players[spid] = {
        id: spid,
        name: sp.name || "Игрок",
        voiceName: String(sp.voiceName || "").trim(),
        userId: suid,
        avatarType: sp.avatarType || "default",
        avatarValue: sp.avatarValue || "real_01.jpg",
        selectedFrame: sp.selectedFrame || "default",
        isHost: false,
        isBot: Boolean(sp.isBot),
        role: "",
        alive: true,
      };
      if (wantAutoUid && wantAutoUid === suid) mappedAutoModId = spid;
    }
  }
  const autoEnabled = Boolean(s.mafiaAutoHost) && !Boolean(s.mafiaHostIsMod);
  const hostIsMod = Boolean(s.mafiaHostIsMod) && !autoEnabled;
  const room = {
    code,
    hostId: pid,
    roomName: `Мафия • ${name}`,
    isPublic: Boolean(isPublic),
    phase: "LOBBY",
    hostIsModerator: hostIsMod,
    autoModEnabled: autoEnabled,
    autoModId: autoEnabled ? (mappedAutoModId || pid) : "",
    autoNightSec: Number(s.mafiaAutoNightSec || 30),
    autoDayDiscussSec: Number(s.mafiaAutoDiscSec || 60),
    autoNominationSec: Number(s.mafiaAutoNomSec || 45),
    autoVotingSec: Number(s.mafiaAutoVoteSec || 30),
    autoPauseBetweenSec: Number(s.mafiaAutoPauseSec || 4),
    autoFakeDeadRoleTurns: s.mafiaAutoFakeDead !== false,
    autoTimerEndMs: 0,
    autoTimerTotalSec: 0,
    autoTimerPaused: false,
    autoTimerRemainingMs: 0,
    autoFakeEndMs: 0,
    autoRepeatNonce: 0,
    endReactions: {},
    revealOnElimination: s.mafiaRevealMode || "choice",
    summaryMode: "classic",
    manualRoles: false,
    moderatorId: "",
    players,
    nightNumber: 0,
    activeNightRole: "",
    pendingTargets: {},
    confirmedTargets: {},
    history: [],
    dayNumber: 0,
    turnQueue: [],
    turnIndex: 0,
    nominees: [],
    dayVotes: {},
    tieCandidates: [],
    isRevote: false,
    skipCooldownIds: [],
    skipGrantedIds: [],
    exiledPlayerId: "",
    dayBanner: "",
    revealedRoles: {},
    winner: "",
    winnerReason: "",
    updatedAt: Date.now(),
  };
  try {
    await fbReq("PUT", `/rooms/mafia_${code}.json`, room);
    if (isPublic) {
      registerPublicRoom({ mode: "mafia", code, name: room.roomName, players: Object.keys(players).length });
    }
    mafiaState.myId = pid;
    mafiaState.room = room;
    mafiaState.copiedCode = false;
    saveActiveRoomSession({ mode: "mafia", code, myId: pid });
    deps.setRoute("mafia_room");
    startPoll(code);
    if (opts.autoStart) {
      const ids = Object.keys(room.players || {});
      const isAuto = Boolean(room.autoModEnabled);
      if (ids.length >= (isAuto ? 5 : 4)) {
        const modId = isAuto
          ? (room.autoModId && room.players?.[room.autoModId] ? room.autoModId : room.hostId)
          : room.hostIsModerator
            ? room.hostId
            : ids[Math.floor(Math.random() * ids.length)];
        const up = {};
        if (isAuto) {
          const nonMods = ids.filter((id) => id !== modId);
          const pool = rolesForPlayerCount(ids.length).filter((x) => x !== "host_mod");
          for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
          }
          Object.entries(room.players || {}).forEach(([id, p]) => {
            up[id] = { ...p, role: id === modId ? "host_mod" : "", alive: true, elimNote: "" };
          });
          nonMods.forEach((pId, i) => {
            up[pId] = { ...up[pId], role: pool[i] || "civilian", alive: true };
          });
        } else {
          Object.entries(room.players || {}).forEach(([id, p]) => {
            up[id] = { ...p, role: id === modId ? "host_mod" : "", alive: true, elimNote: "" };
          });
        }
        mafiaState.manualMode = false;
        mafiaState.manualAssignments = {};
        mafiaState.autoLastAnnounceKey = "";
        mafiaState.autoLastNightRole = "";
        mafiaState.autoAdvancingKey = "";
        await putMafiaRoom({
          ...room,
          phase: isAuto ? "ROLE_REVEAL" : "ROLE_SETUP",
          autoLaunchGrace: isAuto,
          moderatorId: modId,
          manualRoles: false,
          players: up,
        });
      }
    }
    return code;
  } catch (e) {
    mafiaState.error = `Не удалось создать комнату: ${e.message}`;
    return "";
  } finally {
    mafiaState.loading = false;
    renderHostApp();
  }
}

export async function mafiaJoinByCode(codeOverride) {
  mafiaState.joinCode = String(codeOverride || "").trim().toUpperCase();
  return mafiaJoinRoom();
}

async function mafiaJoinRoom() {
  const user = getCurrentUser();
  if (!user) {
    deps.setRoute("profile");
    renderHostApp();
    return;
  }
  const name = user.nick.trim();
  const code = mafiaState.joinCode.trim().toUpperCase();
  if (!name || code.length < 4) return;
  mafiaState.error = "";
  mafiaState.loading = true;
  renderHostApp();

  try {
    const existing = await fbReq("GET", `/rooms/mafia_${code}.json`);
    if (!existing) {
      mafiaState.error = `Комната ${code} не найдена.`;
      showTopToast(mafiaState.error, "crimson");
      return false;
    }
    const myUid = String(user.id || "");
    const existingPlayer = myUid
      ? Object.values(existing.players || {}).find((p) => p && String(p.userId || "") === myUid)
      : null;

    if (existing.phase !== "LOBBY") {
      if (existing.phase === "FINISHED") {
        mafiaState.error = `В комнате ${code} партия уже завершилась.`;
        showTopToast(mafiaState.error, "crimson");
        return false;
      }
      // Сначала проверяем, был ли этот игрок уже в партии (по userId) -> возвращаем на его место!
      if (existingPlayer && existingPlayer.id) {
        mafiaState.myId = existingPlayer.id;
        mafiaState.room = existing;
        saveActiveRoomSession({ mode: "mafia", code, myId: existingPlayer.id, autoResume: true });
        deps.setRoute("mafia_room");
        startPoll(code);
        showTopToast("🔄 Вы вошли в партию!", "emerald");
        return true;
      }
      // Вход в идущую партию в режиме Наблюдателя (видит все роли!)
      const specId = "spec_" + genId();
      mafiaState.myId = specId;
      mafiaState.room = existing;
      saveActiveRoomSession({ mode: "mafia", code, myId: specId, isSpectator: true, autoResume: true });
      deps.setRoute("mafia_room");
      startPoll(code);
      return true;
    }
    // Если уже в лобби по userId - возвращаем на своё место без дубликата!
    if (existingPlayer && existingPlayer.id) {
      mafiaState.myId = existingPlayer.id;
      mafiaState.room = existing;
      saveActiveRoomSession({ mode: "mafia", code, myId: existingPlayer.id });
      deps.setRoute("mafia_room");
      startPoll(code);
      return true;
    }
    const pid = genId();
    const me = {
      id: pid,
      name,
      voiceName: String(user.realName || "").trim(),
      userId: String(user.id),
      avatarType: user.avatarType || "default",
      avatarValue: user.avatarValue || "real_01.jpg",
      selectedFrame: user.selectedFrame || "default",
      isHost: false,
      role: "",
      alive: true,
    };
    await fbReq("PUT", `/rooms/mafia_${code}/players/${pid}.json`, me);
    const ts = nextTs(existing.updatedAt);
    await fbReq("PUT", `/rooms/mafia_${code}/updatedAt.json`, ts).catch(() => {});
    mafiaState.myId = pid;
    mafiaState.room = { ...existing, updatedAt: ts, players: { ...(existing.players || {}), [pid]: me } };
    saveActiveRoomSession({ mode: "mafia", code, myId: pid });
    deps.setRoute("mafia_room");
    startPoll(code);
    return true;
  } catch (e) {
    mafiaState.error = `Ошибка входа: ${e.message}`;
    showTopToast(mafiaState.error, "crimson");
    return false;
  } finally {
    mafiaState.loading = false;
    renderHostApp();
  }
}

export async function mafiaResumeRoom(rawCode, savedMyId) {
  const code = String(rawCode || "").trim().toUpperCase();
  let pid = String(savedMyId || "");
  if (code.length < 4 || !pid) return false;
  try {
    const existing = await fbReq("GET", `/rooms/mafia_${code}.json`);
    if (!existing) return false;
    const isSpec = pid.startsWith("spec_");
    if (isSpec) {
      if (existing.phase === "FINISHED") return false;
    } else if (!existing.players?.[pid] && existing.hostId !== pid) {
      const uid = String(getCurrentUser()?.id || "");
      const byUid = uid ? Object.values(existing.players || {}).find((p) => p && String(p.userId || "") === uid) : null;
      if (byUid && byUid.id) pid = byUid.id;
      else return false;
    }
    mafiaState.myId = pid;
    mafiaState.room = existing;
    mafiaState.copiedCode = false;
    saveActiveRoomSession({ mode: "mafia", code, myId: pid, isSpectator: pid.startsWith("spec_"), autoResume: true });
    if (existing.isPublic && existing.hostId === pid && existing.phase !== "FINISHED") {
      registerPublicRoom({ mode: "mafia", code, name: existing.roomName || `Мафия`, players: Object.keys(existing.players || {}).length });
    }
    deps.setRoute("mafia_room");
    startPoll(code);
    renderHostApp();
    return true;
  } catch {
    return false;
  }
}

export async function mafiaLeaveRoom(goToStart = false) {
  stopPoll();
  const r = mafiaState.room;
  const pid = mafiaState.myId;
  const isSpec = String(pid || "").startsWith("spec_");
  const isActiveGame = Boolean(r && r.phase && r.phase !== "LOBBY" && r.phase !== "FINISHED" && r.phase !== "ROLE_SETUP");
  mafiaState.room = null;
  if (isActiveGame && !isSpec && r && pid) {
    // Во время активной партии НЕ удаляем комнату и не убиваем игрока, чтобы можно было вернуться кнопкой сверху!
    markActiveRoomManualLeave("mafia", r.code);
    deps.setRoute(goToStart ? "start" : "mafia_hub");
    renderHostApp();
    return;
  }
  clearActiveRoomSession("mafia", r?.code || "");
  deps.setRoute(goToStart ? "start" : "mafia_hub");
  renderHostApp();
  if (r && pid && !String(pid).startsWith("spec_")) {
    try {
      if (r.phase === "FINISHED") {
        // На экране итогов не удаляем комнату, чтобы остальные спокойно дочитали роли и историю
        if (r.isPublic && r.hostId === pid) unregisterPublicRoom("mafia", r.code);
      } else if (r.phase === "LOBBY" || r.phase === "ROLE_SETUP") {
        if (r.hostId === pid || (r.phase === "ROLE_SETUP" && r.moderatorId === pid)) {
          await fbReq("DELETE", `/rooms/mafia_${r.code}.json`);
          if (r.isPublic) unregisterPublicRoom("mafia", r.code);
        } else {
          await fbReq("DELETE", `/rooms/mafia_${r.code}/players/${pid}.json`);
          const remCount = Object.keys(r.players || {}).filter((k) => k !== pid).length;
          if (r.phase === "ROLE_SETUP" && remCount < 4) {
            await fbReq("PATCH", `/rooms/mafia_${r.code}.json`, { phase: "LOBBY", moderatorId: "", updatedAt: nextTs(r.updatedAt) }).catch(() => {});
          } else {
            await fbReq("PUT", `/rooms/mafia_${r.code}/updatedAt.json`, nextTs(r.updatedAt)).catch(() => {});
          }
        }
      }
    } catch {}
  }
}

async function mafiaConfirmNightChoice(targetId) {
  const r = mafiaState.room;
  const me = mafiaState.myId;
  const actor = r?.players?.[me];
  if (!r || !actor || r.phase !== "NIGHT" || !actor.alive || actor.role !== r.activeNightRole) return;
  const target = r.players?.[targetId];
  if (!target) return;

  const commBlockedNow = actor.role === "commissar" && Boolean(r.nightButterflyTarget && r.nightButterflyTarget === me);
  const fb = actionFeedback(actor.role, target, commBlockedNow);
  mafiaState.writeEpoch += 1;
  mafiaState.inFlightWrites += 1;
  try {
    // Точечная запись подтверждения, чтобы 2 мафии не затирали друг друга!
    await Promise.all([
      fbReq("PUT", `/rooms/mafia_${r.code}/pendingTargets/${me}.json`, targetId),
      fbReq("PUT", `/rooms/mafia_${r.code}/confirmedTargets/${me}.json`, targetId),
      fbReq("PUT", `/rooms/mafia_${r.code}/lastActionFeedback/${me}.json`, fb.text),
      fbReq("PUT", `/rooms/mafia_${r.code}/lastActionColor/${me}.json`, fb.color),
    ]);
    const latest = (await fbReq("GET", `/rooms/mafia_${r.code}.json`).catch(() => r)) || r;
    if (latest.phase !== "NIGHT" || latest.activeNightRole !== actor.role) return;
    const ts = nextTs(Math.max(latest.updatedAt || 0, mafiaState.room?.updatedAt || 0));
    await fbReq("PUT", `/rooms/mafia_${r.code}/updatedAt.json`, ts).catch(() => {});
    const merged = { ...latest, updatedAt: ts };
    mafiaState.room = merged;
    renderHostApp();

    const aliveMafias = Object.values(merged.players || {}).filter((p) => p.alive && p.role === "mafia");
    const stepDone = actor.role === "mafia" && aliveMafias.length > 1
      ? aliveMafias.every((m) => merged.confirmedTargets?.[m.id] === targetId)
      : true;
    if (!stepDone) return;

    setTimeout(async () => {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const after = await fbReq("GET", `/rooms/mafia_${r.code}.json`);
          if (!after || after.phase !== "NIGHT" || after.activeNightRole !== actor.role) return;
          if (actor.role === "mafia") {
            const curMafias = Object.values(after.players || {}).filter((p) => p.alive && p.role === "mafia");
            if (curMafias.length > 1 && !curMafias.every((m) => after.confirmedTargets?.[m.id] === targetId)) return;
          }
          const recorded = { ...after };
          if (actor.role === "commissar") {
            const isBlocked = Boolean(after.nightButterflyTarget && after.nightButterflyTarget === me);
            recorded.nightCommissarActor = me;
            recorded.nightCommissarTarget = targetId;
            recorded.nightCommissarIsMafia = !isBlocked && target.role === "mafia";
            if (!isBlocked) {
              recorded.commissarChecks = { ...(after.commissarChecks || {}), [targetId]: target.role === "mafia" };
            }
          } else if (actor.role === "mafia") {
            recorded.nightMafiaActors = aliveMafias.map((m) => m.id);
            recorded.nightMafiaTarget = targetId;
          } else if (actor.role === "doctor") {
            recorded.nightDoctorActor = me;
            recorded.nightDoctorTarget = targetId;
          } else if (actor.role === "butterfly") {
            recorded.nightButterflyActor = me;
            recorded.nightButterflyTarget = targetId;
          } else if (actor.role === "maniac") {
            recorded.nightManiacActor = me;
            recorded.nightManiacTarget = targetId;
          }
          const nextRole = nextAliveNightRole(recorded, actor.role);
          const nextRoom = nextRole
            ? { ...recorded, activeNightRole: nextRole, pendingTargets: {}, confirmedTargets: {}, updatedAt: Date.now() }
            : resolveNight(recorded);
          await putMafiaRoom(nextRoom);
          return;
        } catch {}
      }
    }, 1000);
  } finally {
    mafiaState.inFlightWrites = Math.max(0, mafiaState.inFlightWrites - 1);
  }
}

function showSelfConfirmModal(title, message, onConfirm) {
  const overlayRoot = deps.overlayRoot;
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="glass-card" style="width:min(88vw,360px);margin:0;text-align:center;padding:22px;border-color:var(--crimson);">
      <div style="font-size:19px;font-weight:800;color:var(--crimson);">${esc(title)}</div>
      <div style="font-size:14.5px;color:var(--text);margin:12px 0 20px;line-height:1.4;">${esc(message)}</div>
      <div class="grid-2">
        <button class="btn-outline" id="self-cf-no">Нет</button>
        <button class="btn-gold" id="self-cf-yes" style="height:48px;">Да</button>
      </div>
    </div>
  `;
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  modal.querySelector("#self-cf-no").onclick = () => modal.remove();
  modal.querySelector("#self-cf-yes").onclick = () => {
    modal.remove();
    onConfirm();
  };
}

function showMafiaHistoryModal(room, showFull = false) {
  const overlayRoot = deps.overlayRoot;
  const rawHist = Array.isArray(room.history) ? room.history : [];
  // Не показываем обычным игрокам итоги последней ночи до нажатия «Начать день»
  const hist = !showFull && room.phase === "NIGHT_SUMMARY" && rawHist.length > 0
    ? rawHist.slice(0, -1)
    : rawHist;
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="glass-card gold" style="width:min(92vw,420px);max-height:82dvh;display:flex;flex-direction:column;margin:0;padding:18px;">
      <div style="font-size:19px;font-weight:800;color:var(--gold);margin-bottom:10px;">${showFull ? "📜 Полная история ночей" : "📜 Хроника ночей"}</div>
      <div style="overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
        ${
          hist.length === 0
            ? `<div style="color:var(--text-sec);font-size:14px;">История пока пуста.</div>`
            : hist
                .map(
                  (rec) => `
                <div style="font-weight:800;color:var(--gold);margin-top:4px;">${rec.nightNumber} ночь</div>
                ${(showFull ? rec.lines || [] : rec.publicLines || [])
                  .map(
                    (l) => `
                  <div class="mafia-summary-line" style="color:${summaryLineHex(l.color)};border-color:${summaryLineHex(l.color)}55;background:${summaryLineHex(l.color)}18;">
                    ${esc(l.text)}
                  </div>
                `
                  )
                  .join("")}
              `
                )
                .join("")
        }
      </div>
      <button class="btn-gold" id="mh-close" style="height:46px;">Закрыть</button>
    </div>
  `;
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  modal.querySelector("#mh-close").onclick = () => modal.remove();
}

function showMafiaNotebookModal(r) {
  const overlayRoot = document.getElementById("overlay-root");
  if (!overlayRoot || !r) return;
  const players = sortedPlayersOf(r).filter((p) => p.id !== r.moderatorId);
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";

  const draw = () => {
    const isModViewer = r.moderatorId === mafiaState.myId;
    const latestHist = (r.history || [])[(r.history || []).length - 1];
    const hiddenNightDeaths = r.phase === "NIGHT_SUMMARY" && !isModViewer
      ? new Set(latestHist?.killedIds || [])
      : new Set();
    modal.innerHTML = `
      <div class="mafia-notebook-paper">
        <div class="row-between" style="margin-bottom:6px;">
          <div class="mafia-nb-title">📓 Заметки детектива</div>
          <button id="m-nb-close" style="background:none;border:none;font-size:20px;font-weight:900;color:#991b1b;cursor:pointer;">✕</button>
        </div>
        <div style="font-size:12px;color:#475569;margin-bottom:8px;">1 нажатие - обвести (подозреваю), 2-е - вычеркнуть (точно НЕ он), 3-е - сбросить:</div>
        ${players
          .map((p) => {
            const rawMarks = mafiaState.notebookMarks[p.id];
            const markMap = rawMarks && typeof rawMarks === "object" && !Array.isArray(rawMarks) ? rawMarks : {};
            const showAlive = p.alive || hiddenNightDeaths.has(p.id);
            return `
              <div class="mafia-nb-row">
                <div class="mafia-nb-name ${showAlive ? "" : "dead"}">${esc(p.name)}${p.id === mafiaState.myId ? " (я)" : ""}</div>
                <div class="mafia-nb-stamps">
                  ${NOTEBOOK_STAMPS.map((st) => {
                    const stMode = markMap[st.id] || "";
                    const cls = stMode === "yes" ? `picked ${st.danger ? "danger" : ""}` : stMode === "no" ? "crossed" : "";
                    return `
                    <button class="mafia-nb-stamp ${cls}" data-nb-mark="${esc(p.id)}:${st.id}">
                      ${stMode === "no" ? "✕ " : ""}${st.emoji} ${st.label}
                    </button>
                  `;
                  }).join("")}
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
    modal.querySelector("#m-nb-close").onclick = () => modal.remove();
    modal.querySelectorAll("[data-nb-mark]").forEach((btn) => {
      btn.onclick = () => {
        const [pid, markId] = btn.dataset.nbMark.split(":");
        const prev = mafiaState.notebookMarks[pid];
        const curMap = prev && typeof prev === "object" && !Array.isArray(prev) ? { ...prev } : {};
        const curState = curMap[markId] || "";
        if (!curState) curMap[markId] = "yes";
        else if (curState === "yes") curMap[markId] = "no";
        else delete curMap[markId];
        if (Object.keys(curMap).length === 0) delete mafiaState.notebookMarks[pid];
        else mafiaState.notebookMarks[pid] = curMap;
        deps?.playUiDrop?.();
        draw();
      };
    });
  };
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  draw();
}

function showMafiaRolesModal(room) {
  const overlayRoot = deps.overlayRoot;
  const players = sortedPlayersOf(room);
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="glass-card gold" style="width:min(92vw,400px);max-height:82dvh;display:flex;flex-direction:column;margin:0;padding:18px;">
      <div style="font-size:19px;font-weight:800;color:var(--gold);margin-bottom:10px;">🎩 Роли игроков</div>
      <div style="overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
        ${players
          .map((p) => {
            const role = MAFIA_ROLES[p.role] || MAFIA_ROLES.civilian;
            return `
              <div class="row-between" style="padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                <span style="color:${p.alive ? "var(--text)" : "var(--text-muted)"};">${p.alive ? "" : "☠️ "}${esc(p.name)}</span>
                <span class="pill" style="color:${role.color};border-color:${role.color}66;">${role.emoji} ${role.title}</span>
              </div>
            `;
          })
          .join("")}
      </div>
      <button class="btn-gold" id="mr-close" style="height:46px;">Закрыть</button>
    </div>
  `;
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  modal.querySelector("#mr-close").onclick = () => modal.remove();
}

export function renderMafiaHub(appEl) {
  const user = getCurrentUser();
  const hadChatFocus = document.activeElement?.id === "m-night-chat-inp" || mafiaState.keepChatFocus;
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="mhub-back">←</button>
        <div>
          <div class="topbar-sub">${tr("Можно играть на расстоянии • от 4 игроков", "Play remotely • 4+ players")}</div>
          <div class="topbar-title">${tr("Мафия", "Mafia")}</div>
        </div>
      </div>

      ${mafiaState.error ? `<div class="error-box">${esc(mafiaState.error)}</div>` : ""}

      ${
        !user
          ? `
          <div class="glass-card gold" style="text-align:center;padding:24px 18px;">
            <div style="font-size:34px;margin-bottom:8px;">👤</div>
            <div style="font-size:19px;font-weight:800;margin-bottom:6px;">${tr("Войдите в аккаунт", "Sign In Required")}</div>
            <div style="font-size:13.5px;color:var(--text-sec);margin-bottom:16px;">
              ${tr("Для онлайн-игры в Мафию войдите или создайте профиль - ник и аватар подтянутся автоматически.", "Sign in or create a profile to play Mafia online.")}
            </div>
            <button class="btn-gold" id="mhub-go-profile">👤 ${tr("Войти / Создать аккаунт", "Sign In / Create Account")}</button>
          </div>
        `
          : `
          <div class="glass-card gold clickable" id="mhub-open-profile" style="padding:14px 16px;">
            <div class="row-between">
              <div style="display:flex;align-items:center;gap:12px;">
                <img src="${avatarImgSrc(user)}" class="profile-avatar-sm" alt="" />
                <div>
                  <div style="font-weight:800;font-size:16px;color:var(--gold);">${esc(user.nick)}</div>
                  <div style="font-size:12px;color:var(--text-sec);">ID: ${esc(user.id)}</div>
                </div>
              </div>
              <span class="pill" style="font-size:11px;">${tr("Профиль", "Profile")} ›</span>
            </div>
          </div>

          <p class="eyebrow" style="margin-top:10px;">${tr("Выберите действие", "Choose Action")}</p>
          <button class="btn-gold" id="mhub-create" ${mafiaState.loading ? "disabled" : ""}>
            ${mafiaState.loading ? tr("Загрузка...", "Loading...") : tr("＋ Создать комнату", "＋ Create Room")}
          </button>

          <button class="btn-outline" id="mhub-public-rooms" style="margin-top:10px;border-color:rgba(74,222,128,0.55);color:#4ade80;">
            🌐 ${tr("Публичные комнаты", "Public Rooms")}
          </button>

          <fieldset class="join-code-fieldset">
            <legend class="join-code-legend">${tr("Вход по коду", "Join by Code")}</legend>
            <div class="code-input-row">
              <input class="input code-input" id="mhub-code" maxlength="8" placeholder="A1B2C3" value="${esc(mafiaState.joinCode)}" />
              <button type="button" class="paste-code-btn" id="mhub-paste" title="${tr("Вставить код из буфера обмена", "Paste room code")}">
                <span>📋</span><span>${tr("Вставить", "Paste")}</span>
              </button>
            </div>
            <div class="code-err-hint" id="mhub-code-err">${tr("Введите код комнаты (например, A1B2C3)", "Enter room code (e.g. A1B2C3)")}</div>
            <button class="btn-gold" id="mhub-join" style="margin-top:12px;" ${mafiaState.loading ? "disabled" : ""}>
              ${mafiaState.loading ? tr("Подключение...", "Connecting...") : tr("🔑 Войти в комнату", "🔑 Join Room")}
            </button>
          </fieldset>
        `
      }

      <button class="btn-outline" id="mhub-cards" style="margin-top:14px;">🃏 ${tr("Карты ролей Мафии (7)", "Mafia Role Cards (7)")}</button>
      <button class="btn-outline" id="mhub-rules" style="margin-top:10px;">📖 ${tr("Правила Мафии и роли", "Mafia Rules & Roles")}</button>
    </div>
  `;

  document.getElementById("mhub-back").onclick = () => {
    deps.setRoute("games");
    renderHostApp();
  };
  document.getElementById("mhub-cards").onclick = () => {
    deps.setRoute("mafia_cards");
    renderHostApp();
  };
  document.getElementById("mhub-rules").onclick = () => {
    deps.setRoute("mafia_rules");
    renderHostApp();
  };

  if (!user) {
    document.getElementById("mhub-go-profile").onclick = () => {
      deps.setRoute("profile");
      renderHostApp();
    };
    return;
  }

  document.getElementById("mhub-open-profile").onclick = () => {
    deps.setRoute("profile");
    renderHostApp();
  };
  document.getElementById("mhub-create").onclick = () =>
    openRoomPrivacyChoiceModal((isPub) => mafiaCreateRoom(isPub));
  const mPubBtn = document.getElementById("mhub-public-rooms");
  if (mPubBtn) {
    mPubBtn.onclick = () =>
      openPublicRoomsModal("mafia", (code) => mafiaJoinByCode(code));
  }
  const codeInp = document.getElementById("mhub-code");
  const mErr = document.getElementById("mhub-code-err");
  const jb = document.getElementById("mhub-join");
  const syncMCode = () => {
    if (codeInp) {
      codeInp.value = mafiaState.joinCode;
      codeInp.classList.remove("code-input-err");
      codeInp.placeholder = "A1B2C3";
    }
    mErr?.classList.remove("show");
    if (jb) jb.disabled = mafiaState.loading;
  };
  if (codeInp) {
    codeInp.oninput = (e) => {
      mafiaState.joinCode = e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8);
      syncMCode();
    };
  }
  const pasteBtn = document.getElementById("mhub-paste");
  if (pasteBtn) {
    pasteBtn.onclick = async () => {
      const text = await readClipboardSafe();
      const cleaned = (text || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8);
      if (cleaned) {
        mafiaState.joinCode = cleaned;
        syncMCode();
        pasteBtn.classList.add("pasted");
        pasteBtn.innerHTML = `<span>✓</span><span>${tr("Готово", "Done")}</span>`;
        setTimeout(() => {
          pasteBtn.classList.remove("pasted");
          pasteBtn.innerHTML = `<span>📋</span><span>${tr("Вставить", "Paste")}</span>`;
        }, 1200);
        return;
      }
      showTopToast("Буфер обмена пуст", "crimson");
      codeInp?.focus();
    };
  }
  if (jb) {
    jb.onclick = () => {
      if (mafiaState.joinCode.trim().length < 4) {
        codeInp?.classList.add("code-input-err");
        if (codeInp) codeInp.placeholder = tr("Введите код", "Enter code");
        mErr?.classList.add("show");
        jb.classList.remove("code-shake");
        void jb.offsetWidth;
        jb.classList.add("code-shake");
        codeInp?.focus();
        return;
      }
      mafiaJoinRoom();
    };
  }
}

export function renderMafiaCards(appEl) {
  const roleList = [
    { ...MAFIA_ROLES.host_mod, team: tr("Управление игрой", "Game Host"), minP: tr("Базовый", "Core") },
    { ...MAFIA_ROLES.mafia, team: tr("Команда Мафии", "Mafia Team"), minP: tr("Базовый", "Core") },
    { ...MAFIA_ROLES.commissar, team: tr("Команда Мирных", "Town Team"), minP: tr("Базовый", "Core") },
    { ...MAFIA_ROLES.civilian, team: tr("Команда Мирных", "Town Team"), minP: tr("Базовый", "Core") },
    { ...MAFIA_ROLES.doctor, team: tr("Команда Мирных", "Town Team"), minP: tr("От 5 игроков", "5+ players") },
    { ...MAFIA_ROLES.butterfly, team: tr("Команда Мирных", "Town Team"), minP: tr("От 6 игроков", "6+ players") },
    { ...MAFIA_ROLES.maniac, team: tr("Нейтрал (сам за себя)", "Neutral Solo"), minP: tr("От 7 игроков", "7+ players") },
  ];

  const hadChatFocus = document.activeElement?.id === "m-night-chat-inp" || mafiaState.keepChatFocus;
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="mcards-back">←</button>
        <div>
          <div class="topbar-sub">${tr("Все роли • 7 карт", "All Roles • 7 Cards")}</div>
          <div class="topbar-title">${tr("Карты Мафии", "Mafia Cards")}</div>
        </div>
      </div>

      <div class="mafia-role-grid">
        ${roleList
          .map(
            (ro) => `
          <div class="mafia-role-card" data-mrole="${ro.id}" style="border-color:${ro.color}99;">
            <span class="pill" style="color:${ro.color};border-color:${ro.color}66;font-size:10px;font-weight:800;padding:3px 7px;">${esc(ro.minP)}</span>
            ${
              ro.arts && ro.arts.length > 0
                ? `<div class="mafia-role-card-art-wrap">
                    <img class="mafia-role-card-art" src="${ro.arts[0]}" alt="${esc(roleTitle(ro))}" loading="lazy" decoding="async" />
                    ${ro.arts.length > 1 ? `<span class="mafia-art-badge">${ro.arts.length} ${tr("арта", "arts")}</span>` : ""}
                  </div>`
                : `<div class="mafia-role-card-emoji">${ro.emoji}</div>`
            }
            <div style="font-size:17.5px;font-weight:900;color:${ro.color};">${esc(roleTitle(ro))}</div>
            <div style="font-size:12px;font-weight:600;color:var(--text);margin-top:4px;line-height:1.35;opacity:0.85;">${esc(ro.team)}</div>
          </div>
        `
          )
          .join("")}
      </div>
    </div>
  `;

  document.getElementById("mcards-back").onclick = () => {
    deps.setRoute("mafia_hub");
    renderHostApp();
  };

  appEl.querySelectorAll("[data-mrole]").forEach((card) => {
    card.onclick = () => {
      let curRoleIdx = Math.max(0, roleList.findIndex((x) => x.id === card.dataset.mrole));
      let swipeLock = false;
      const modal = document.createElement("div");
      modal.className = "modal-backdrop";

      const closeModal = () => modal.remove();

      const drawRoleModal = (enterFromDir = 0) => {
        const ro = roleList[curRoleIdx] || roleList[0];
        let artIdx = 0;
        const arts = Array.isArray(ro.arts) ? ro.arts : [];
        const swipeHint = `${curRoleIdx > 0 ? "‹ " : ""}${curRoleIdx + 1} / ${roleList.length}${curRoleIdx < roleList.length - 1 ? " ›" : ""} • свайп влево/вправо`;

        modal.innerHTML = `
          <div class="glass-card" id="mrole-swipe-card" style="width:min(92vw,390px);margin:0;text-align:center;padding:20px;border:3px solid ${ro.color};--rc:${ro.color};max-height:88vh;overflow-y:auto;">
            <span class="pill" style="color:${ro.color};border-color:${ro.color}88;">${esc(ro.team.toUpperCase())}</span>
            ${
              arts.length > 1
                ? `<div class="mafia-art-nums">
                    ${arts
                      .map(
                        (_, i) =>
                          `<button class="mafia-art-num ${i === 0 ? "active" : ""}" data-mart="${i}" type="button">${i + 1}</button>`
                      )
                      .join("")}
                  </div>`
                : ""
            }
            ${
              arts.length > 0
                ? `<div class="mafia-modal-art-stage">
                    ${
                      arts.length > 1
                        ? `<button class="mafia-nav-arrow left hidden" id="mrole-prev" type="button" aria-label="Предыдущее фото">‹</button>`
                        : ""
                    }
                    <div class="mafia-modal-art-wrap" style="border-color:${ro.color}88;">
                      <img class="mafia-modal-art" id="mrole-art-img" src="${arts[0]}" alt="${esc(ro.title)}" draggable="false" />
                    </div>
                    ${
                      arts.length > 1
                        ? `<button class="mafia-nav-arrow right" id="mrole-next" type="button" aria-label="Следующее фото">›</button>`
                        : ""
                    }
                  </div>`
                : `<div style="font-size:74px;margin:14px 0 8px;">${ro.emoji}</div>`
            }
            <div style="font-size:25px;font-weight:900;color:${ro.color};margin-top:10px;">${esc(roleTitle(ro))}</div>
            <div style="font-size:13px;color:var(--gold);margin-top:3px;font-weight:800;">${esc(ro.minP)}</div>
            <div style="font-size:14.5px;font-weight:600;color:var(--text);margin:10px 0 14px;line-height:1.45;">${esc(roleDesc(ro))}</div>
            <button class="btn-gold" id="mrole-close" style="height:44px;">${tr("Закрыть", "Close")}</button>
            <div class="preview-swipe-hint">${swipeHint}</div>
          </div>
        `;

        const cardBox = modal.querySelector("#mrole-swipe-card");
        const imgEl = modal.querySelector("#mrole-art-img");
        const prevBtn = modal.querySelector("#mrole-prev");
        const nextBtn = modal.querySelector("#mrole-next");
        const numBtns = Array.from(modal.querySelectorAll("[data-mart]"));

        if (cardBox && enterFromDir !== 0) {
          cardBox.style.transition = "none";
          cardBox.style.transform = `translateX(${enterFromDir * 58}%) rotate(${enterFromDir * 2.5}deg)`;
          cardBox.style.opacity = "0.22";
          void cardBox.offsetWidth;
          requestAnimationFrame(() => {
            cardBox.style.transition = "transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 210ms ease";
            cardBox.style.transform = "translateX(0) rotate(0deg)";
            cardBox.style.opacity = "1";
          });
        }

        const syncArt = (newIdx) => {
          if (arts.length <= 1) return;
          const clamped = Math.max(0, Math.min(arts.length - 1, newIdx));
          if (clamped === artIdx) return;
          artIdx = clamped;
          if (imgEl) {
            imgEl.classList.add("switching");
            setTimeout(() => {
              imgEl.src = arts[artIdx];
              imgEl.classList.remove("switching");
            }, 95);
          }
          numBtns.forEach((b, i) => b.classList.toggle("active", i === artIdx));
          if (prevBtn) prevBtn.classList.toggle("hidden", artIdx <= 0);
          if (nextBtn) nextBtn.classList.toggle("hidden", artIdx >= arts.length - 1);
        };

        const bindPress = (btn, delta) => {
          if (!btn) return;
          const setPressed = (on) => btn.classList.toggle("pressed", on);
          btn.addEventListener("pointerdown", (e) => { e.stopPropagation(); setPressed(true); });
          btn.addEventListener("pointerup", () => setPressed(false));
          btn.addEventListener("pointerleave", () => setPressed(false));
          btn.addEventListener("pointercancel", () => setPressed(false));
          btn.onclick = (e) => {
            e.stopPropagation();
            syncArt(artIdx + delta);
          };
        };

        bindPress(prevBtn, -1);
        bindPress(nextBtn, 1);
        numBtns.forEach((btn) => {
          btn.onclick = (e) => {
            e.stopPropagation();
            syncArt(Number(btn.dataset.mart) || 0);
          };
        });

        // Horizontal swipe between Mafia roles
        if (cardBox && roleList.length > 1) {
          let startX = 0, startY = 0, startTime = 0, dx = 0, dragging = false, decided = false, blocked = false;
          const onStart = (x, y) => {
            if (swipeLock) return;
            startX = x; startY = y; startTime = performance.now();
            dx = 0; dragging = false; decided = false; blocked = false;
            cardBox.classList.remove("edge-bounce-shake");
          };
          const onMove = (x, y, ev) => {
            if (swipeLock || !startTime) return;
            const rawDx = x - startX;
            const rawDy = y - startY;
            if (!decided) {
              if (Math.abs(rawDx) < 8 && Math.abs(rawDy) < 8) return;
              decided = true;
              if (Math.abs(rawDy) > Math.abs(rawDx) * 1.15) {
                startTime = 0;
                return;
              }
              dragging = true;
              cardBox.style.transition = "none";
            }
            if (!dragging) return;
            if (ev && ev.cancelable) ev.preventDefault();
            dx = rawDx;
            const tryingPrev = dx > 0 && curRoleIdx === 0;
            const tryingNext = dx < 0 && curRoleIdx === roleList.length - 1;
            blocked = tryingPrev || tryingNext;
            if (blocked) {
              const damped = Math.sign(dx) * Math.min(34, Math.abs(dx) * 0.22);
              cardBox.style.transform = `translateX(${damped}px)`;
              cardBox.style.opacity = "1";
            } else {
              const rot = Math.max(-6, Math.min(6, dx / 42));
              cardBox.style.transform = `translateX(${dx}px) rotate(${rot}deg)`;
              cardBox.style.opacity = String(Math.max(0.55, 1 - Math.abs(dx) / 520));
            }
          };
          const onEnd = () => {
            if (!dragging) { startTime = 0; return; }
            const elapsed = Math.max(1, performance.now() - startTime);
            const velocity = Math.abs(dx) / elapsed;
            startTime = 0; dragging = false;
            if (blocked) {
              cardBox.style.transition = "transform 130ms ease-out";
              cardBox.style.transform = "translateX(0)";
              if (Math.abs(dx) > 18) {
                setTimeout(() => {
                  cardBox.style.transition = "";
                  cardBox.classList.remove("edge-bounce-shake");
                  void cardBox.offsetWidth;
                  cardBox.classList.add("edge-bounce-shake");
                }, 130);
              }
              return;
            }
            if (Math.abs(dx) > 64 || (Math.abs(dx) > 28 && velocity > 0.42)) {
              swipeLock = true;
              const step = dx < 0 ? 1 : -1;
              const outDir = dx < 0 ? -1 : 1;
              cardBox.style.transition = "transform 165ms cubic-bezier(0.4, 0, 1, 1), opacity 155ms ease";
              cardBox.style.transform = `translateX(${outDir * 108}%) rotate(${outDir * 5}deg)`;
              cardBox.style.opacity = "0";
              setTimeout(() => {
                curRoleIdx += step;
                swipeLock = false;
                drawRoleModal(-outDir);
              }, 160);
            } else {
              cardBox.style.transition = "transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease";
              cardBox.style.transform = "translateX(0) rotate(0deg)";
              cardBox.style.opacity = "1";
            }
          };

          cardBox.addEventListener("touchstart", (e) => {
            if (e.target.closest("button")) return;
            if (e.touches.length === 1) onStart(e.touches[0].clientX, e.touches[0].clientY);
          }, { passive: true });
          cardBox.addEventListener("touchmove", (e) => {
            if (e.touches.length === 1) onMove(e.touches[0].clientX, e.touches[0].clientY, e);
          }, { passive: false });
          cardBox.addEventListener("touchend", onEnd);
          cardBox.addEventListener("touchcancel", onEnd);

          let mouseDown = false;
          cardBox.addEventListener("mousedown", (e) => {
            if (e.button !== 0 || e.target.closest("button")) return;
            mouseDown = true;
            onStart(e.clientX, e.clientY);
          });
          const onWinMove = (e) => { if (mouseDown) onMove(e.clientX, e.clientY, e); };
          const onWinUp = () => { if (mouseDown) { mouseDown = false; onEnd(); } };
          window.addEventListener("mousemove", onWinMove);
          window.addEventListener("mouseup", onWinUp);
          const cleanup = () => {
            window.removeEventListener("mousemove", onWinMove);
            window.removeEventListener("mouseup", onWinUp);
          };
          modal._cleanupSwipe?.();
          modal._cleanupSwipe = cleanup;
        }

        modal.querySelector("#mrole-close").onclick = () => {
          modal._cleanupSwipe?.();
          closeModal();
        };
      };

      drawRoleModal(0);
      modal.onclick = (e) => {
        if (e.target === modal) {
          modal._cleanupSwipe?.();
          closeModal();
        }
      };
      deps.overlayRoot.appendChild(modal);
    };
  });
}

export function renderMafiaRules(appEl) {
  const hadChatFocus = document.activeElement?.id === "m-night-chat-inp" || mafiaState.keepChatFocus;
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="mrules-back">←</button>
        <div>
          <div class="topbar-sub">Роли, ночь, день и условия победы</div>
          <div class="topbar-title">Правила Мафии</div>
        </div>
      </div>

      <div class="glass-card gold">
        <div class="eyebrow">Роли (от 4 игроков)</div>
        <div style="font-size:17px;font-weight:700;margin-bottom:6px;">Состав и порядок добавления</div>
        <div style="color:var(--text-sec);line-height:1.45;font-size:14px;">
          Минимум 4 игрока: Ведущий, Мафия, Комиссар и Мирный.<br/>
          • 5-й: + Доктор<br/>
          • 6-й: + Ночная бабочка<br/>
          • 7-й: + Маньяк<br/>
          • 8+: 8-й Мирный, 9-й Мафия, 10-11 Мирный, 12-й Мафия (далее Мирный → Мирный → Мафия).
        </div>
      </div>

      <div class="glass-card gold">
        <div class="eyebrow">Ночь</div>
        <div style="font-size:17px;font-weight:700;margin-bottom:6px;">Порядок пробуждения</div>
        <div style="color:var(--text-sec);line-height:1.45;font-size:14px;">
          1. <b>Ночная бабочка</b> - забирает 1 игрока (нельзя себя и 2 ночи подряд). Даёт алиби на день, защищает гостя от нападений и <b>отменяет его ночной ход</b> (Доктора, Комиссара, единственной Мафии или Маньяка). Исключение: если она пришла к Маньяку, а он выбрал целью её саму - Бабочка гибнет, но её алиби на него всё равно действует днём! Если Бабочку убили другие - гость погибает вместе с ней.<br/>
          2. <b>Мафия</b> - выбирает жертву (если мафий несколько - согласовывают одну цель).<br/>
          3. <b>Маньяк</b> - убивает любого игрока, включая Мафию.<br/>
          4. <b>Доктор</b> - лечит 1 игрока (нельзя себя в 1-ю ночь и нельзя одного 2 ночи подряд). Спасает от <b>одной</b> атаки, но при двойной атаке Мафии и Маньяка игрок всё равно погибает.<br/>
          5. <b>Комиссар</b> - проверяет 1 игрока по горячим следам: Мафия красным, остальные (включая Маньяка) зелёным.
        </div>
      </div>

      <div class="glass-card gold">
        <div class="eyebrow">День и победа</div>
        <div style="font-size:17px;font-weight:700;margin-bottom:6px;">Голосование и 5 исходов</div>
        <div style="color:var(--text-sec);line-height:1.45;font-size:14px;">
          Игроки по очереди выставляют кандидатов (или пропускают), затем по очереди голосуют. Нельзя пропускать голосование <b>2 дня подряд</b> и на <b>переголосовании</b> (кроме случая, когда на голосовании остался только ты сам, либо если Ведущий выдал разрешение на пропуск). В режиме «По желанию» призрак может вскрыть свою карту в любой день.<br/><br/>
          • <b>Мирные</b> побеждают, когда выбыли вся Мафия и Маньяк.<br/>
          • <b>Мафия</b> побеждает, когда живых Мафий ≥ мирных (если Маньяк мёртв), либо Мафий строго больше всех остальных вместе с Маньяком.<br/>
          • <b>Маньяк</b> побеждает, когда Мафия мертва, а он остался 1 на 1 с мирным (или последним выжившим).<br/>
          • <b>Дуэль 1 на 1: Мафия против Маньяка</b> - победителя выбирает Ведущий.<br/>
          • <b>Город опустел...</b> - если в живых не осталось ни одного игрока.
        </div>
      </div>
    </div>
  `;
  document.getElementById("mrules-back").onclick = () => {
    deps.setRoute("mafia_hub");
    renderHostApp();
  };
}

export function renderMafiaRoom(appEl) {
  const r = mafiaState.room;
  if (!r) return;
  const players = sortedPlayersOf(r);
  const myId = mafiaState.myId;
  const me = r.players?.[myId];
  const isHost = r.hostId === myId;
  const isMod = r.moderatorId === myId;

  const phaseLabels = {
    LOBBY: "Мафия • Лобби",
    ROLE_SETUP: "Мафия • Распределение ролей",
    ROLE_REVEAL: "Мафия • Раздача ролей",
    NIGHT: `Мафия • 🌙 Ночь ${r.nightNumber}`,
    NIGHT_SUMMARY: `Мафия • 🌅 Итоги ${r.nightNumber}-й ночи`,
    DAY: `Мафия • ☀️ День ${r.dayNumber}`,
    NOMINATION: `Мафия • Выставление`,
    VOTING: `Мафия • 🗳 Голосование`,
    VOTE_TIE: "Мафия • ⚖️ Ничья",
    EXILE_CHOICE: "Мафия • ⚖️ Изгнание",
    DAY_DONE: `Мафия • 🌆 Итог дня ${r.dayNumber}`,
    MODERATOR_DECISION: "Мафия • ⚔️ Дуэль 1 на 1",
    FINISHED: "Мафия • 🏆 Партия завершена",
  };

  let bodyHtml = "";

  if (r.phase === "LOBBY") {
    bodyHtml = `
      <div class="lobby-game-banner">
        <div class="lobby-game-banner-emoji">🎩</div>
        <div style="flex:1;min-width:0;">
          <div style="font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:var(--gold);">Ожидание игры</div>
          <div style="font-size:17px;font-weight:800;color:var(--text);margin-top:2px;">Мафия • 7 ролей</div>
        </div>
      </div>

      <div class="glass-card gold clickable" id="m-copy-code" style="text-align:center;">
        <div class="eyebrow">Код комнаты</div>
        <div class="code-banner">${esc(r.code)}</div>
        <div style="font-size:13px;color:${mafiaState.copiedCode ? "var(--emerald)" : "var(--gold)"};">
          ${mafiaState.copiedCode ? "✓ Код скопирован!" : "📋 Нажмите, чтобы скопировать код"}
        </div>
      </div>

      <button class="btn-outline" id="m-show-qr" style="margin-bottom:10px;height:44px;">📱 ${tr("Показать QR-код для входа", "Show Join QR Code")}</button>

      <div class="glass-card">
        <div class="row-between" style="margin-bottom:10px;">
          <div style="font-weight:700;">Игроки</div>
          ${(() => {
            const minNeed = r.autoModEnabled ? 5 : 4;
            return `<span class="pill ${players.length >= minNeed ? "emerald" : ""}" style="font-weight:800;">${players.length}/${minNeed} ${players.length >= minNeed ? "✓ Готово" : r.autoModEnabled ? "4 активных + Автовед." : "мин."}</span>`;
          })()}
        </div>
        ${players
          .map(
            (p, i) => `
          <div class="row-between lobby-player-row" data-mlobby-pid="${esc(p.id)}">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
              <img src="${avatarImgSrc(p)}" class="profile-avatar-xs" alt="" />
              <span style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${i + 1}. ${esc(p.name)}</span>
              ${isFriendUserId(p.userId) ? `<span class="pill emerald" style="font-size:10px;padding:2px 7px;flex-shrink:0;">🤝 Друг</span>` : ""}
            </div>
            ${
              p.isHost
                ? `<span class="pill">ХОСТ</span>`
                : isHost
                  ? `<button class="back-btn" data-mkick="${esc(p.id)}" style="width:32px;height:32px;font-size:14px;color:var(--crimson);border-color:rgba(229,57,53,0.4);">✕</button>`
                  : ""
            }
          </div>
        `
          )
          .join("")}
      </div>

      ${renderLobbyFriendsInviteHtml({ lobbyUserIds: players.map((p) => p.userId) })}

      ${(() => {
        const revMode = r.revealOnElimination || "choice";
        const revLabels = [
          ["auto", "Автоматически"],
          ["choice", "По желанию"],
          ["never", "Нет"],
        ];
        const roClass = isHost ? "" : "readonly-host-box";
        const ctrlClass = isHost ? "" : "readonly-host-controls";
        return `
          <div class="glass-card gold ${roClass}">
            ${!isHost ? `<div class="row-between" style="margin-bottom:10px;"><span style="font-size:12px;color:var(--text-sec);font-weight:700;">⚙️ Настройки комнаты</span><span class="pill" style="font-size:10px;padding:3px 8px;color:var(--text-sec);border-color:rgba(255,255,255,0.2);">🔒 Только хост</span></div>` : ""}
            <div class="${ctrlClass}">
              <div class="row-between" style="${r.hostIsModerator ? "opacity:0.45;" : ""}">
                <div>
                  <div style="font-weight:700;font-size:15px;">🤖 Автоведущий (отдельное устройство)</div>
                  <div style="font-size:12.5px;color:var(--text-sec);margin-top:2px;">
                    ${r.hostIsModerator ? "Недоступно, пока включён «Ведущий - хост»" : r.autoModEnabled ? "ON: озвучивает фазы и ники, ведёт таймеры без спойлеров" : "OFF: живой ведущий управляет партией вручную"}
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                  ${
                    r.hostIsModerator
                      ? `<span class="pill" style="font-size:10.5px;color:var(--text-muted);border-color:rgba(255,255,255,0.16);">🔒 Блок</span>`
                      : `<span class="hs-pool-state ${r.autoModEnabled ? "on" : ""}">${r.autoModEnabled ? "ON" : "OFF"}</span>
                         <button class="toggle-switch ${r.autoModEnabled ? "on" : ""}" id="m-toggle-automod" ${isHost ? "" : "disabled"}><span class="toggle-knob"></span></button>`
                  }
                </div>
              </div>

              ${
                r.autoModEnabled
                  ? (() => {
                      const selAutoId = (r.autoModId && r.players?.[r.autoModId]) ? r.autoModId : r.hostId;
                      const renderTimerRow = (key, label, val, presets, minV, maxV) => `
                        <div style="margin-top:10px;">
                          <div class="row-between" style="margin-bottom:5px;">
                            <span style="font-size:12.5px;font-weight:700;color:var(--text);">${label}</span>
                            <span style="font-size:12px;font-weight:800;color:var(--gold);">${val} сек</span>
                          </div>
                          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
                            ${presets.map((s) => `<button type="button" class="chip ${Number(val) === s ? "active" : ""}" data-mautotimer="${key}:${s}" ${isHost ? "" : "disabled"} style="padding:4px 9px;font-size:12px;">${s}с</button>`).join("")}
                            <input type="number" min="${minV}" max="${maxV}" value="${val}" data-mautocustom="${key}" ${isHost ? "" : "disabled"} class="input" style="width:68px;height:30px;font-size:12px;padding:0 8px;text-align:center;" />
                          </div>
                        </div>
                      `;
                      return `
                        <div style="margin-top:12px;padding:10px 12px;border-radius:12px;background:rgba(232,200,114,0.08);border:1px solid rgba(232,200,114,0.28);">
                          <div style="font-size:12.5px;font-weight:800;color:var(--gold);margin-bottom:6px;">📱 Устройство Автоведущего (его все слушают):</div>
                          <div style="display:flex;gap:6px;flex-wrap:wrap;">
                            ${players.map((p) => `<button type="button" class="chip ${selAutoId === p.id ? "active" : ""}" data-mautodev="${esc(p.id)}" ${isHost ? "" : "disabled"} style="padding:5px 10px;font-size:12px;">${selAutoId === p.id ? "🔊 " : ""}${esc(p.name)}</button>`).join("")}
                          </div>
                          ${renderTimerRow("autoNightSec", "🌙 Выбор роли ночью", r.autoNightSec || 30, [15, 30, 45, 60], 5, 180)}
                          ${renderTimerRow("autoDayDiscussSec", "☀️ Обсуждение днём", r.autoDayDiscussSec || 60, [30, 60, 120, 180], 10, 600)}
                          ${renderTimerRow("autoNominationSec", "📢 Выставление", r.autoNominationSec || 45, [20, 30, 45, 60], 10, 300)}
                          ${renderTimerRow("autoVotingSec", "🗳 Голосование", r.autoVotingSec || 30, [15, 30, 45, 60], 10, 300)}
                          ${renderTimerRow("autoPauseBetweenSec", "⏳ Пауза между фазами", r.autoPauseBetweenSec || 4, [2, 4, 6, 10], 1, 30)}
                          <div class="row-between" style="margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.08);">
                            <div style="padding-right:8px;">
                              <div style="font-weight:700;font-size:13px;">👻 Ход выбывшей не вскрывшейся роли</div>
                              <div style="font-size:11.5px;color:var(--text-sec);margin-top:2px;">
                                ${r.autoFakeDeadRoleTurns !== false ? "ON: объявляет роль и завершает ход случайно (5-30с)" : "OFF: выбывшие роли сразу пропускаются"}
                              </div>
                            </div>
                            <button class="toggle-switch ${r.autoFakeDeadRoleTurns !== false ? "on" : ""}" id="m-toggle-autofake" ${isHost ? "" : "disabled"}><span class="toggle-knob"></span></button>
                          </div>
                        </div>
                      `;
                    })()
                  : ""
              }

              <div style="height:1px;background:rgba(255,255,255,0.08);margin:14px 0;"></div>
              <div class="row-between" style="${r.autoModEnabled ? "opacity:0.45;" : ""}">
                <div>
                  <div style="font-weight:700;font-size:15px;">🎩 Ведущий - хост комнаты</div>
                  <div style="font-size:12.5px;color:var(--text-sec);margin-top:2px;">
                    ${r.autoModEnabled ? "Недоступно при включённом Автоведущем" : r.hostIsModerator ? "ON: ведущим станет хост комнаты" : "OFF: ведущий выбирается случайно"}
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                  <span class="hs-pool-state ${!r.autoModEnabled && r.hostIsModerator ? "on" : ""}">${!r.autoModEnabled && r.hostIsModerator ? "ON" : "OFF"}</span>
                  <button class="toggle-switch ${!r.autoModEnabled && r.hostIsModerator ? "on" : ""}" id="m-toggle-hostmod" ${isHost && !r.autoModEnabled ? "" : "disabled"}><span class="toggle-knob"></span></button>
                </div>
              </div>

              <div style="height:1px;background:rgba(255,255,255,0.08);margin:14px 0;"></div>

              <div style="font-weight:700;font-size:15px;margin-bottom:4px;">🃏 Показать роль после вылета</div>
              <div style="font-size:12.5px;color:var(--text-sec);margin-bottom:10px;">
                ${
                  revMode === "auto"
                    ? "Роль выбывшего игрока сразу открывается всем"
                    : revMode === "never"
                      ? "Роли выбывших скрыты до конца партии"
                      : "Выбывший сам решает, открыть ли свою карту"
                }
              </div>
              <div class="segmented">
                ${revLabels
                  .map(
                    ([id, label]) =>
                      `<button class="seg-btn ${revMode === id ? "active" : ""}" data-mreveal="${id}" ${isHost ? "" : "disabled"} style="font-size:12px;padding:0 4px;">${label}</button>`
                  )
                  .join("")}
              </div>
            </div>
          </div>
          ${(() => {
            const minNeed = r.autoModEnabled ? 5 : 4;
            return isHost
              ? `<button class="btn-gold" id="m-start-lobby" ${players.length < minNeed ? "disabled" : ""}>
                  ${players.length < minNeed ? (r.autoModEnabled ? `Ожидание игроков (${players.length}/5 - 4 активных + Автовед.)` : `Ожидание игроков (${players.length}/4)`) : "▶ Начать игру"}
                </button>`
              : `<div class="glass-card" style="text-align:center;color:var(--text-sec);">
                  <div>Ожидаем старт игры «Мафия» от организатора...</div>
                  <div style="margin-top:8px;"><span class="pill ${players.length >= minNeed ? "emerald" : ""}" style="font-weight:800;">Участников: ${players.length}/${minNeed}</span></div>
                </div>`;
          })()}
        `;
      })()}
    `;
  } else if (r.phase === "ROLE_SETUP") {
    const modName = r.players?.[r.moderatorId]?.name || "Ведущий";
    if (!isMod) {
      bodyHtml = `
        <div class="glass-card gold" style="text-align:center;padding:24px;">
          <div style="font-size:52px;">🎩</div>
          <div style="font-size:20px;font-weight:800;color:var(--gold);margin-top:10px;">Ведущий: ${esc(modName)}</div>
          <div style="color:var(--text-sec);margin-top:6px;">Ведущий настраивает раздачу ролей...</div>
        </div>
      `;
    } else {
      const nonMods = players.filter((p) => p.id !== r.moderatorId);
      const autoRoles = rolesForPlayerCount(players.length).filter((x) => x !== "host_mod");
      const roleQuotas = {};
      autoRoles.forEach((rid) => (roleQuotas[rid] = (roleQuotas[rid] || 0) + 1));
      const usedCounts = {};
      nonMods.forEach((p) => {
        const rid = mafiaState.manualAssignments[p.id];
        if (rid) usedCounts[rid] = (usedCounts[rid] || 0) + 1;
      });
      const remainingCount = nonMods.filter((p) => !mafiaState.manualAssignments[p.id]).length;
      const allValid = !mafiaState.manualMode || (
        remainingCount === 0 &&
        Object.entries(roleQuotas).every(([rid, need]) => (usedCounts[rid] || 0) === need)
      );

      bodyHtml = `
        <div class="glass-card gold">
          <span class="pill">ВЫ - ВЕДУЩИЙ</span>
          <div class="row-between" style="margin-top:12px;">
            <div>
              <div style="font-weight:700;font-size:15px;">Раздать роли вручную</div>
              <div style="font-size:12.5px;color:var(--text-sec);margin-top:2px;">
                ${mafiaState.manualMode ? "ON: выберите роль каждому ниже (повторный клик снимает)" : "OFF: роли раздадутся случайно"}
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="hs-pool-state ${mafiaState.manualMode ? "on" : ""}">${mafiaState.manualMode ? "ON" : "OFF"}</span>
              <button class="toggle-switch ${mafiaState.manualMode ? "on" : ""}" id="m-toggle-manual"><span class="toggle-knob"></span></button>
            </div>
          </div>
        </div>
        ${
          !mafiaState.manualMode
            ? `
            <div class="glass-card">
              <div style="font-weight:700;color:var(--gold);margin-bottom:8px;">Состав на ${players.length} игроков:</div>
              <div style="font-size:14px;line-height:1.6;">
                🎩 Ведущий: 1 (Вы)<br/>
                ${Object.entries(roleQuotas)
                  .map(([rid, cnt]) => `${MAFIA_ROLES[rid].emoji} ${MAFIA_ROLES[rid].title}: ${cnt}`)
                  .join("<br/>")}
              </div>
            </div>
          `
            : `
            <div class="glass-card" style="padding:12px 14px;">
              <div style="font-size:12.5px;font-weight:700;color:var(--gold);margin-bottom:6px;">Квота ролей на ${players.length} игроков:</div>
              <div style="font-size:12.5px;color:var(--text-sec);line-height:1.5;">
                ${ASSIGNABLE_ROLES.filter((rid) => (roleQuotas[rid] || 0) > 0)
                  .map((rid) => `${MAFIA_ROLES[rid].emoji} ${MAFIA_ROLES[rid].title}: ${usedCounts[rid] || 0}/${roleQuotas[rid]}`)
                  .join(" &nbsp;•&nbsp; ")}
              </div>
            </div>
            ${nonMods
              .map((p) => {
                const cur = mafiaState.manualAssignments[p.id] || "";
                const curRo = cur ? MAFIA_ROLES[cur] : null;
                return `
                  <div class="glass-card" style="padding:14px;">
                    <div class="row-between" style="margin-bottom:8px;">
                      <span style="font-weight:700;">${esc(p.name)}</span>
                      ${curRo ? `<span class="pill" style="color:${curRo.color};border-color:${curRo.color}66;">${curRo.emoji} ${curRo.title}</span>` : `<span class="pill" style="color:var(--text-muted);">Не выбрана</span>`}
                    </div>
                    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
                      ${ASSIGNABLE_ROLES.map((rid) => {
                        const ro = MAFIA_ROLES[rid];
                        const sel = cur === rid;
                        const maxQ = roleQuotas[rid] || 0;
                        const used = usedCounts[rid] || 0;
                        const disabled = !sel && (maxQ <= 0 || used >= maxQ);
                        const shortLabel = rid === "butterfly" ? "Бабочка" : ro.title.split(" ")[0];
                        return `<button class="filter-pill-btn mafia-role-pick-btn ${sel ? "active" : ""} ${disabled ? "is-disabled" : ""}" ${disabled ? "disabled" : ""} data-massign="${esc(p.id)}:${rid}" style="${sel ? `background:${ro.color};border-color:${ro.color};color:#050507;` : ""}font-size:11px;padding:7px 4px;">${ro.emoji} ${shortLabel}</button>`;
                      }).join("")}
                    </div>
                  </div>
                `;
              })
              .join("")}
          `
        }
        ${
          mafiaState.manualMode && remainingCount > 0
            ? `<button class="btn-outline" id="m-assign-rest-random" style="margin-bottom:8px;border-color:var(--gold-border);color:var(--gold);">🎲 Раздать остальным рандомно (${remainingCount})</button>`
            : ""
        }
        <button class="btn-gold" id="m-confirm-roles" ${allValid ? "" : "disabled"}>
          ${allValid ? "Подтвердить и раздать роли" : `Назначьте роли всем игрокам (осталось: ${remainingCount})`}
        </button>
      `;
    }
  } else if (r.phase === "ROLE_REVEAL") {
    if (isMod && r.autoModEnabled) {
      bodyHtml = `
        <div class="glass-card gold" style="text-align:center;padding:22px;">
          <span class="pill">🤖 АВТОВЕДУЩИЙ • БЕЗ СПОЙЛЕРОВ</span>
          <div style="font-size:52px;margin-top:10px;">🔊</div>
          <div style="font-size:21px;font-weight:900;color:var(--gold);margin-top:6px;">Раздача ролей</div>
          <div style="color:var(--text-sec);font-size:13.5px;margin-top:6px;line-height:1.45;">
            Игроки смотрят свои роли на экранах. Роли здесь скрыты, чтобы никто случайно не увидел спойлер.
          </div>
        </div>
        <button class="btn-gold" id="m-start-night">🌙 Начать 1-ю ночь сейчас</button>
      `;
    } else if (isMod) {
      const hostArt = pickMafiaRoleArt("host_mod", `${r.code}:${r.moderatorId || myId}`);
      bodyHtml = `
        <div class="glass-card gold" style="text-align:center;padding:18px;">
          <span class="pill">ВАША РОЛЬ • ВЕДУЩИЙ</span>
          ${
            hostArt
              ? `<div class="mafia-modal-art-wrap" style="border-color:rgba(232,200,114,0.75);max-width:210px;margin:12px auto 6px;">
                  <img class="mafia-modal-art" src="${hostArt}" alt="Ведущий" />
                </div>`
              : ""
          }
          <div style="font-size:22px;font-weight:900;color:var(--gold);margin-top:4px;">Ведущий</div>
          <div style="color:var(--text-sec);font-size:13px;margin-top:4px;">Вы управляете ночью, днём и голосованием</div>
        </div>
        <div class="glass-card gold">
          <span class="pill">СПИСОК РОЛЕЙ ИГРОКОВ</span>
          <div style="margin-top:12px;display:flex;flex-direction:column;gap:8px;">
            ${players
              .map((p) => {
                const ro = MAFIA_ROLES[p.role] || MAFIA_ROLES.civilian;
                return `
                  <div class="row-between">
                    <span>${esc(p.name)}</span>
                    <span class="pill" style="color:${ro.color};border-color:${ro.color}66;">${ro.emoji} ${ro.title}</span>
                  </div>
                `;
              })
              .join("")}
          </div>
        </div>
        <button class="btn-gold" id="m-start-night">🌙 Начать 1-ю ночь</button>
      `;
    } else if (me) {
      const ro = MAFIA_ROLES[me.role] || MAFIA_ROLES.civilian;
      const roleArt = pickMafiaRoleArt(me.role, `${r.code}:${me.id}`);
      const allies = me.role === "mafia" ? players.filter((p) => p.role === "mafia" && p.id !== me.id).map((p) => p.name) : [];
      bodyHtml = `
        <div class="glass-card" style="text-align:center;border-color:${ro.color};padding:22px;">
          <span class="pill" style="color:${ro.color};border-color:${ro.color}66;">ВАША РОЛЬ</span>
          ${
            roleArt
              ? `<div class="mafia-modal-art-wrap" style="border-color:${ro.color}88;margin:14px auto 10px;">
                  <img class="mafia-modal-art" src="${roleArt}" alt="${esc(ro.title)}" />
                </div>`
              : `<div style="font-size:70px;margin:14px 0 8px;">${ro.emoji}</div>`
          }
          <div style="font-size:28px;font-weight:900;color:${ro.color};">${ro.title}</div>
          <div style="color:var(--text-sec);font-size:14px;margin-top:8px;line-height:1.4;">${ro.desc}</div>
          ${allies.length ? `<div style="color:var(--crimson);font-weight:700;margin-top:12px;">Напарники по мафии: ${esc(allies.join(", "))}</div>` : ""}
          <div style="color:var(--text-muted);font-size:12.5px;margin-top:16px;">Ожидаем, пока ведущий объявит 1-ю ночь...</div>
        </div>
      `;
    }
  } else if (r.phase === "NIGHT") {
    const activeRole = MAFIA_ROLES[r.activeNightRole] || MAFIA_ROLES.civilian;
    const myFb = r.lastActionFeedback?.[myId];
    const myFbCol = r.lastActionColor?.[myId];
    const fbHex = myFbCol === "red" ? "#ff4d5a" : myFbCol === "green" ? "#4ade80" : myFbCol === "purple" ? "#e066ff" : "#e8c872";
    const renderMafiaNightChatHtml = () => {
      if (r.activeNightRole !== "mafia") return "";
      const msgs = (r.nightChat || []).filter((m) => Number(m.night || 0) === Number(r.nightNumber || 0));
      return `
        <div class="glass-card" style="margin-top:10px;border-color:rgba(229,57,53,0.45);padding:12px;">
          <div style="font-weight:800;font-size:13px;color:#ff6b6b;margin-bottom:6px;">💬 Чат Мафии (видит только Мафия)</div>
          <div id="m-night-chat-list" style="max-height:140px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;margin-bottom:8px;">
            ${
              msgs.length
                ? msgs.map((m) => `<div style="font-size:12.5px;padding:5px 8px;border-radius:8px;background:rgba(255,255,255,0.05);"><b style="color:#ff8a80;">${esc(m.senderName)}:</b> ${esc(m.text)}</div>`).join("")
                : `<div style="font-size:12px;color:var(--text-muted);">Сообщений пока нет - обсудите, кого убрать этой ночью...</div>`
            }
          </div>
          <div style="display:flex;gap:6px;">
            <input class="input" id="m-night-chat-inp" maxlength="120" placeholder="Написать мафии..." value="${esc(mafiaState.chatDraft || "")}" style="flex:1;height:38px;font-size:13px;" />
            <button type="button" class="btn-gold" id="m-night-chat-send" style="width:auto;padding:0 14px;height:38px;font-size:13px;">➤</button>
          </div>
        </div>
      `;
    };

    if (isMod && r.autoModEnabled) {
      bodyHtml = `
        <div class="glass-card gold" style="text-align:center;padding:22px;">
          <span class="pill">🤖 АВТОВЕДУЩИЙ • 🌙 НОЧЬ ${r.nightNumber}</span>
          <div style="font-size:56px;margin-top:10px;">${activeRole.emoji}</div>
          <div style="font-size:22px;font-weight:900;color:${activeRole.color};margin-top:6px;">
            Сейчас ходит: ${activeRole.title}
          </div>
          <div style="color:var(--text-sec);font-size:13px;margin-top:6px;">
            Роли и выборы скрыты (режим без спойлеров). Слушайте диктора.
          </div>
        </div>
      `;
    } else if (isMod) {
      const pendingEntries = Object.entries(r.pendingTargets || {});
      const pendingSet = new Set(Object.values(r.pendingTargets || {}));
      const roleHasAlive = players.some((p) => p.alive && p.role === r.activeNightRole);
      bodyHtml = `
        <div class="glass-card gold">
          <span class="pill">🌙 НОЧЬ ${r.nightNumber} • ЭКРАН ВЕДУЩЕГО</span>
          <div style="font-size:20px;font-weight:800;color:${activeRole.color};margin-top:10px;">
            Сейчас ходит: ${activeRole.emoji} ${activeRole.title}
          </div>
          <div style="margin-top:8px;font-size:14px;">
            ${
              !roleHasAlive
                ? (() => {
                    const rolePlayers = players.filter((p) => p.role === r.activeNightRole);
                    const revealedNames = rolePlayers.filter((p) => Boolean(r.revealedRoles?.[p.id])).map((p) => p.name);
                    const allRevealed = rolePlayers.length > 0 && revealedNames.length === rolePlayers.length;
                    return allRevealed
                      ? `<div style="color:#f59e0b;font-weight:800;margin-bottom:10px;">🃏 Игрок вскрылся (${esc(revealedNames.join(", ") )}) - объявлять этот ход не обязательно!</div>
                         <button class="btn-gold" id="m-finish-night-turn">⏭ Закончить ход</button>`
                      : `<div style="color:#b388ff;font-weight:700;margin-bottom:10px;">👻 Эта роль уже выбыла (карта не вскрыта) - сделайте паузу для вида и нажмите кнопку ниже.</div>
                         <button class="btn-gold" id="m-finish-night-turn">⏭ Закончить ход</button>`;
                  })()
                : `${
                    pendingEntries.length
                      ? pendingEntries
                          .map(([aid, tid]) => {
                            const ok = r.confirmedTargets?.[aid] === tid;
                            return `<div style="color:${ok ? "#4ade80" : "var(--mafia-pending, #ffd60a)"};font-weight:700;">${ok ? "✓" : "⏳"} ${esc(r.players?.[aid]?.name)} → ${esc(r.players?.[tid]?.name)}</div>`;
                          })
                          .join("")
                      : `<span style="color:var(--text-sec);">Ждём выбора игрока...</span>`
                  }
                  <button class="btn-outline" id="m-force-night-turn" style="margin-top:10px;height:40px;font-size:12.5px;border-color:rgba(245,158,11,0.5);color:#f59e0b;">⏭ Пропустить ход роли (если игрок пропал)</button>`
            }
          </div>
        </div>
        <div class="glass-card">
          <div style="font-weight:700;margin-bottom:8px;">🎯 Табло выбора (${activeRole.emoji} ${activeRole.title})</div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${players
              .filter((p) => p.id !== r.moderatorId)
              .map((p) => {
                const pickers = pendingEntries
                  .filter(([, tid]) => tid === p.id)
                  .map(([aid]) => ({
                    name: r.players?.[aid]?.name || "?",
                    ok: r.confirmedTargets?.[aid] === p.id,
                  }));
                const isPend = pickers.length > 0;
                const ro = MAFIA_ROLES[p.role] || MAFIA_ROLES.civilian;
                return `
                  <div class="mafia-player-row ${isPend ? "pending" : ""}" style="flex-wrap:wrap;gap:6px;">
                    <span style="color:${isPend ? "var(--mafia-pending, #ffd60a)" : p.alive ? "var(--text)" : "var(--text-muted)"};font-weight:${isPend ? "800" : "500"};">
                      ${p.alive ? "" : "☠️ "}${esc(p.name)}
                    </span>
                    <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
                      ${pickers.map((pk) => `<span class="pill" style="font-size:10.5px;color:${pk.ok ? "#4ade80" : "#ffd60a"};border-color:${pk.ok ? "#4ade80" : "#ffd60a"};">${pk.ok ? "✓" : "🎯"} ${esc(pk.name)}</span>`).join("")}
                      <span class="pill" style="font-size:11px;color:${ro.color};border-color:${ro.color}66;">${ro.emoji} ${ro.title}</span>
                    </div>
                  </div>
                `;
              })
              .join("")}
          </div>
        </div>
      `;
    } else if (!me || !me.alive || me.role !== r.activeNightRole) {
      const myRo = me ? MAFIA_ROLES[me.role] : null;
      const isGhost = Boolean(me && !me.alive);
      const isSpec = String(myId || "").startsWith("spec_");
      const canSeeNightRoles = isGhost || isSpec;
      const ghostRolesHtml = canSeeNightRoles
        ? `
          <div class="glass-card" style="margin-top:12px;">
            <div style="font-weight:700;margin-bottom:8px;">👁 Все роли игроков</div>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${players
                .filter((p) => p.id !== r.moderatorId)
                .map((p) => {
                  const ro = MAFIA_ROLES[p.role] || MAFIA_ROLES.civilian;
                  return `
                    <div class="mafia-player-row">
                      <span style="color:${p.alive ? "var(--text)" : "var(--text-muted)"};font-weight:600;">
                        ${p.alive ? "" : "👻 "}${esc(p.name)}
                      </span>
                      <span class="pill" style="color:${ro.color};border-color:${ro.color}66;">${ro.emoji} ${ro.title}</span>
                    </div>
                  `;
                })
                .join("")}
            </div>
          </div>
        `
        : "";
      bodyHtml = `
        <div class="glass-card" style="text-align:center;padding:24px;${isGhost ? "border-color:#b388ff;" : isSpec ? "border-color:var(--gold);" : ""}">
          <div style="font-size:58px;">${isGhost ? "👻" : isSpec ? "👁" : "🌙"}</div>
          <div style="font-size:24px;font-weight:800;color:${isGhost ? "#b388ff" : "var(--gold)"};margin-top:8px;">
            ${isGhost ? `Вы - Призрак (Ночь ${r.nightNumber})` : isSpec ? `Наблюдатель (Ночь ${r.nightNumber})` : `Ночь ${r.nightNumber}`}
          </div>
          <div style="color:var(--text-sec);margin-top:6px;">
            ${isGhost ? "Вы выбыли из игры. Наблюдайте за партией как призрак и не подсказывайте живым." : isSpec ? `Сейчас ходит: ${activeRole.emoji} ${activeRole.title}` : "Город спит... Ожидайте своей очереди."}
          </div>
          ${myRo ? `<div style="margin-top:12px;"><span class="pill" style="color:${myRo.color};border-color:${myRo.color}66;">Ваша роль: ${myRo.emoji} ${myRo.title}</span></div>` : ""}
          ${myFb ? `<div class="mafia-summary-line" style="margin-top:14px;color:${fbHex};border-color:${fbHex};background:${fbHex}22;text-align:center;">${esc(myFb)}</div>` : ""}
        </div>
        ${ghostRolesHtml}
      `;
    } else {
      const myPending = r.pendingTargets?.[myId] || "";
      const myConfirmed = r.confirmedTargets?.[myId] || "";
      const aliveMafias = players.filter((p) => p.alive && p.role === "mafia");
      const multiMafia = me.role === "mafia" && aliveMafias.length > 1;
      const allMafiaAgreed = multiMafia && myConfirmed && aliveMafias.every((m) => r.confirmedTargets?.[m.id] === myConfirmed);
      const locked = multiMafia ? allMafiaAgreed : Boolean(myConfirmed);
      const confirmDisabled = !myPending || (multiMafia ? (myConfirmed === myPending && allMafiaAgreed) : Boolean(myConfirmed));
      const waitingAllies = multiMafia && myConfirmed === myPending && !allMafiaAgreed;
      const prompts = {
        commissar: "Выберите игрока для проверки:",
        mafia: multiMafia ? "Согласуйте с напарниками и выберите жертву:" : "Выберите жертву на эту ночь:",
        doctor: "Выберите игрока, которого вылечите:",
        butterfly: "Выберите игрока, к которому придёте:",
        maniac: "Выберите жертву на эту ночь:",
      };
      bodyHtml = `
        <div class="glass-card" style="border-color:${activeRole.color};">
          <span class="pill" style="color:${activeRole.color};border-color:${activeRole.color}66;">🌙 НОЧЬ ${r.nightNumber} • ВАШ ХОД (${activeRole.title.toUpperCase()})</span>
          <div style="font-size:17px;font-weight:700;margin-top:10px;">${prompts[me.role] || "Выберите игрока:"}</div>
          ${
            multiMafia
              ? aliveMafias
                  .filter((a) => a.id !== myId)
                  .map((a) => {
                    const ap = r.pendingTargets?.[a.id];
                    const aok = Boolean(r.confirmedTargets?.[a.id]);
                    return `<div style="font-size:12.5px;color:#38bdf8;margin-top:4px;font-weight:700;">🔫 Напарник ${esc(a.name)}: ${ap ? esc(r.players?.[ap]?.name) + (aok ? " ✓" : " (выбирает)") : "ещё не выбрал"}</div>`;
                  })
                  .join("")
              : ""
          }
        </div>
        ${myFb ? `<div class="mafia-summary-line" style="margin-bottom:12px;color:${fbHex};border-color:${fbHex};background:${fbHex}22;text-align:center;">${esc(myFb)}</div>` : ""}
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
          ${players
            .filter((p) => p.id !== r.moderatorId && p.alive)
            .map((cand) => {
              const reason = disabledReasonForTarget(r, me, cand);
              const sel = myPending === cand.id;
              const allyPickers = multiMafia
                ? aliveMafias.filter((a) => a.id !== myId && r.pendingTargets?.[a.id] === cand.id)
                : [];
              const hasAlly = allyPickers.length > 0;
              const allAlliesMatch = multiMafia && allyPickers.length === aliveMafias.length - 1;
              const commMark = me.role === "commissar" && r.commissarChecks && Object.prototype.hasOwnProperty.call(r.commissarChecks, cand.id)
                ? r.commissarChecks[cand.id]
                : null;
              const rowCls = sel && allAlliesMatch ? "agreed" : sel ? "pending" : hasAlly ? "ally-pick" : "";
              const nameCol = sel && allAlliesMatch ? "#4ade80" : sel ? "var(--mafia-pending, #ffd60a)" : hasAlly ? "#38bdf8" : reason ? "var(--text-muted)" : "var(--text)";
              return `
                <div class="mafia-player-row ${rowCls} ${reason || locked ? "disabled" : "clickable"}" data-mpick="${reason || locked ? "" : esc(cand.id)}">
                  <div>
                    <div style="font-weight:${sel || hasAlly ? "800" : "600"};color:${nameCol};">
                      ${esc(cand.name)}${cand.id === myId ? " (Вы)" : ""}
                    </div>
                    ${reason ? `<div style="font-size:11.5px;color:var(--text-muted);">${esc(reason)}</div>` : ""}
                    ${
                      hasAlly
                        ? `<div style="font-size:11.5px;color:#38bdf8;font-weight:700;margin-top:2px;">🔫 Напарник: ${esc(allyPickers.map((a) => a.name + (r.confirmedTargets?.[a.id] ? " ✓" : "")).join(", "))}</div>`
                        : ""
                    }
                  </div>
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end;">
                    ${
                      commMark !== null
                        ? `<span class="pill" style="color:${commMark ? "#ff4d5a" : "#4ade80"};border-color:${commMark ? "#ff4d5a" : "#4ade80"};">${commMark ? "🔫 МАФИЯ" : "✓ Не мафия"}</span>`
                        : ""
                    }
                    ${
                      sel
                        ? `<span class="pill" style="color:${allAlliesMatch ? "#4ade80" : "var(--mafia-pending, #ffd60a)"};border-color:${allAlliesMatch ? "#4ade80" : "var(--mafia-pending, #ffd60a)"};">${allAlliesMatch ? "СОГЛАСОВАНО" : "ВЫБРАНО"}</span>`
                        : hasAlly
                          ? `<span class="pill" style="color:#38bdf8;border-color:#38bdf8;">🔫 ${esc(allyPickers[0].name)}</span>`
                          : ""
                    }
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
        <button class="btn-gold" id="m-confirm-night" ${confirmDisabled ? "disabled" : ""}>
          ${locked ? "Выбор подтверждён..." : waitingAllies ? "Ждём согласия напарников (можно сменить цель)" : "Подтвердить выбор"}
        </button>
        ${me.role === "mafia" ? renderMafiaNightChatHtml() : ""}
      `;
    }
  } else if (r.phase === "NIGHT_SUMMARY") {
    if (!isMod) {
      bodyHtml = `
        <div class="glass-card gold" style="text-align:center;padding:24px;">
          <div style="font-size:54px;">🌅</div>
          <div style="font-size:22px;font-weight:800;color:var(--gold);margin-top:8px;">Ночь ${r.nightNumber} завершилась</div>
          <div style="color:var(--text-sec);margin-top:6px;">${r.autoModEnabled ? "Автоведущий зачитывает итоги ночи..." : "Ведущий читает итоги ночи и скоро объявит утро..."}</div>
        </div>
      `;
    } else if (r.autoModEnabled) {
      const latest = (r.history || [])[(r.history || []).length - 1];
      const killedNames = (latest?.killedIds || []).map((id) => r.players?.[id]?.name).filter(Boolean);
      const readLines = (latest?.publicLines && latest.publicLines.length) ? latest.publicLines : [];
      bodyHtml = `
        <div class="glass-card gold">
          <span class="pill">🤖 АВТОВЕДУЩИЙ • ИТОГИ ${r.nightNumber}-Й НОЧИ</span>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:12px;">
            ${
              readLines.length
                ? readLines
                    .map(
                      (l) => `
                    <div class="mafia-summary-line" style="color:${summaryLineHex(l.color)};border-color:${summaryLineHex(l.color)}55;background:${summaryLineHex(l.color)}18;">
                      ${esc(l.text)}
                    </div>
                  `
                    )
                    .join("")
                : `<div style="color:var(--text-sec);">Этой ночью никто не совершал действий.</div>`
            }
          </div>
          <div style="margin-top:12px;font-weight:800;color:${killedNames.length ? "#ff4d5a" : "#4ade80"};">
            ${killedNames.length ? `☠️ Погибли этой ночью: ${esc(killedNames.join(", "))}` : "✨ Этой ночью никто не погиб!"}
          </div>
        </div>
        <button class="btn-gold" id="m-start-day">☀️ Перейти ко дню ${(r.dayNumber || 0) + 1}</button>
      `;
    } else {
      const latest = (r.history || [])[(r.history || []).length - 1];
      const killedNames = (latest?.killedIds || []).map((id) => r.players?.[id]?.name).filter(Boolean);
      const readLines = (latest?.publicLines && latest.publicLines.length) ? latest.publicLines : (latest?.lines || []);
      bodyHtml = `
        <div class="glass-card" id="m-mod-summary-roles" style="border-color:var(--gold-border);transition:transform 0.28s cubic-bezier(0.4,0,1,1), opacity 0.26s ease;">
          <div style="font-weight:800;font-size:13px;color:var(--gold);margin-bottom:8px;">🎩 Роли игроков (шпаргалка ведущего)</div>
          <div style="display:flex;flex-direction:column;gap:5px;">
            ${players
              .filter((p) => p.id !== r.moderatorId)
              .map((p) => {
                const ro = MAFIA_ROLES[p.role] || MAFIA_ROLES.civilian;
                return `
                  <div class="row-between" style="font-size:12.5px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
                    <span style="color:${p.alive ? "var(--text)" : "var(--text-muted)"};font-weight:700;">${p.alive ? "" : "☠️ "}${esc(p.name)}</span>
                    <span class="pill" style="font-size:11px;padding:2px 8px;color:${ro.color};border-color:${ro.color}66;">${ro.emoji} ${ro.title}</span>
                  </div>
                `;
              })
              .join("")}
          </div>
        </div>
        <div class="glass-card gold">
          <span class="pill">ИТОГОВАЯ СВОДКА ДЛЯ ЧТЕНИЯ ГОРОДУ</span>
          <div style="font-size:22px;font-weight:800;color:var(--gold);margin:10px 0;">${r.nightNumber} ночь</div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${
              readLines.length
                ? readLines
                    .map(
                      (l) => `
                    <div class="mafia-summary-line" style="color:${summaryLineHex(l.color)};border-color:${summaryLineHex(l.color)}55;background:${summaryLineHex(l.color)}18;">
                      ${esc(l.text)}
                    </div>
                  `
                    )
                    .join("")
                : `<div style="color:var(--text-sec);">Этой ночью никто не совершал действий.</div>`
            }
          </div>
          <div style="margin-top:12px;font-weight:800;color:${killedNames.length ? "#ff4d5a" : "#4ade80"};">
            ${killedNames.length ? `☠️ Погибли этой ночью: ${esc(killedNames.join(", "))}` : "✨ Этой ночью никто не погиб!"}
          </div>
        </div>
        <button class="btn-gold" id="m-start-day">☀️ Начать день ${(r.dayNumber || 0) + 1}</button>
      `;
    }
  } else if (r.phase === "DAY") {
    const isComm = me?.role === "commissar";
    const isGhost = Boolean(me && !me.alive && !isMod);
    const isSpec = String(myId || "").startsWith("spec_");
    const canSeeAllRoles = (isMod && !r.autoModEnabled) || isGhost || isSpec;
    bodyHtml = `
      ${
        isGhost
          ? `<div class="glass-card" style="border-color:#b388ff;text-align:center;color:#b388ff;font-weight:600;">
              <div>👻 Вы - Призрак. Вы выбыли из игры и видите все роли. Не подсказывайте живым!</div>
            </div>`
          : ""
      }
      <div class="glass-card gold" style="text-align:center;">
        <div style="font-size:44px;">☀️</div>
        <div style="font-size:22px;font-weight:800;color:var(--gold);margin-top:4px;">День ${r.dayNumber} • Обсуждение</div>
        <div style="color:var(--text-sec);font-size:13.5px;margin-top:4px;">Обсуждайте вживую, кто может быть мафией или маньяком.</div>
      </div>
      <div class="glass-card">
        <div style="font-weight:700;margin-bottom:8px;">Жители города</div>
        ${players
          .filter((p) => p.id !== r.moderatorId)
          .map((p) => {
            const alibi = p.alive && p.id === r.alibiPlayerId;
            const rev = canSeeAllRoles ? p.role : r.revealedRoles?.[p.id];
            const ro = rev ? MAFIA_ROLES[rev] : null;
            const commMark = isComm && r.commissarChecks && Object.prototype.hasOwnProperty.call(r.commissarChecks, p.id)
              ? r.commissarChecks[p.id]
              : null;
            return `
              <div style="display:flex;flex-direction:column;gap:5px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                <div class="row-between" style="gap:8px;flex-wrap:wrap;">
                  <div style="color:${p.alive ? "var(--text)" : "var(--text-muted)"};font-weight:700;">${p.alive ? "" : "👻 "}${esc(p.name)}</div>
                  <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
                    ${alibi ? `<span class="pill" style="font-size:10.5px;padding:2px 7px;color:#e066ff;border-color:#e066ff88;">🦋 Алиби</span>` : ""}
                    ${commMark !== null ? `<span class="pill" style="font-size:10.5px;padding:2px 7px;color:${commMark ? "#ff4d5a" : "#4ade80"};border-color:${commMark ? "#ff4d5a" : "#4ade80"};">${commMark ? "🔫 МАФИЯ" : "✓ Не мафия"}</span>` : ""}
                    ${ro ? `<span class="pill" style="font-size:11px;padding:2px 8px;color:${ro.color};border-color:${ro.color}66;white-space:nowrap;">${ro.emoji} ${ro.title}</span>` : !p.alive ? `<span class="pill" style="font-size:10.5px;padding:2px 7px;color:#b388ff;border-color:#b388ff66;">👻 ПРИЗРАК</span>` : ""}
                  </div>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
      ${isMod ? `<button class="btn-gold" id="m-start-voting">📢 Начать выставление</button>` : ""}
    `;
  } else if (r.phase === "NOMINATION") {
    const queue = r.turnQueue || [];
    const curId = queue[r.turnIndex || 0];
    const curName = r.players?.[curId]?.name || "?";
    const myTurn = curId === myId;
    const isSpec = String(myId || "").startsWith("spec_");
    const isGhost = Boolean(me && !me.alive && !isMod);
    const canSeeNominees = myTurn || isMod || isGhost || isSpec;
    const nominees = r.nominees || [];
    const nomNamesHtml = canSeeNominees
      ? nominees.length
        ? `<div style="color:var(--gold);font-size:13.5px;margin-top:6px;">Уже выставлены: ${esc(nominees.map((id) => r.players?.[id]?.name).join(", "))}</div>`
        : isMod || isGhost || isSpec
          ? `<div style="color:var(--text-sec);font-size:13px;margin-top:6px;">Пока никто не выставлен</div>`
          : ""
      : "";
    bodyHtml = `
      <div class="glass-card gold">
        <span class="pill">ВЫСТАВЛЕНИЕ (${(r.turnIndex || 0) + 1}/${queue.length})</span>
        <div style="font-size:20px;font-weight:800;color:${myTurn ? "var(--mafia-pending, #ffd60a)" : "var(--text)"};margin-top:8px;">
          ${myTurn ? "Ваша очередь выставить подозреваемого!" : `Сейчас выставляет: ${esc(curName)}`}
        </div>
        ${nomNamesHtml}
      </div>
      ${
        !myTurn
          ? `<div class="glass-card" style="text-align:center;color:var(--text-sec);">${isMod ? "🎩 Вы ведущий - наблюдайте за выставлением кандидатов." : me && !me.alive ? "👻 Вы - Призрак и не участвуете в выставлении." : myId === r.alibiPlayerId ? "У вас алиби от Ночной бабочки - вы пропускаете голосование." : "Ожидайте своей очереди..."}</div>
             ${isMod && curId ? `<button class="btn-outline" id="m-force-nom-turn" style="margin-top:8px;height:42px;font-size:13px;border-color:rgba(245,158,11,0.5);color:#f59e0b;">⏭ Пропустить ход игрока ${esc(curName)} (если пропал)</button>` : ""}`
          : `
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${players
                .filter((p) => p.alive && p.id !== r.moderatorId && p.id !== myId && p.id !== r.alibiPlayerId)
                .map((p) => {
                  const already = nominees.includes(p.id);
                  return `<button class="btn-outline" data-mnom="${esc(p.id)}" style="${already ? "border-color:var(--gold);color:var(--gold);" : ""}">${already ? `Поддержать: ${esc(p.name)} (уже выставлен)` : `Выставить: ${esc(p.name)}`}</button>`;
                })
                .join("")}
              <button class="btn-outline crimson" data-mnom="">Пропустить ход</button>
            </div>
          `
      }
    `;
  } else if (r.phase === "VOTING") {
    const queue = r.turnQueue || [];
    const curId = queue[r.turnIndex || 0];
    const curName = r.players?.[curId]?.name || "?";
    const myTurn = curId === myId;
    const isSpec = String(myId || "").startsWith("spec_");
    const isGhost = Boolean(me && !me.alive && !isMod);
    const nominees = r.nominees || [];
    const isRevote = Boolean(r.isRevote);
    const onlySelfNominee = nominees.length === 1 && nominees[0] === myId;
    const grantedToMe = (r.skipGrantedIds || []).includes(myId);
    const skipBlockedByRepeat = (r.skipCooldownIds || []).includes(myId);
    const canSkipVote = canPlayerSkipVote(r, myId);
    const curVoterSkipBlocked = Boolean(curId && !canPlayerSkipVote(r, curId));
    const votingNomHtml = (isMod || isGhost || isSpec) && nominees.length
      ? `<div style="color:var(--gold);font-size:13.5px;margin-top:6px;">На голосовании: ${esc(nominees.map((id) => r.players?.[id]?.name).join(", "))}</div>`
      : "";
    bodyHtml = `
      <div class="glass-card gold">
        <span class="pill crimson">${isRevote ? "🔄 ПЕРЕГОЛОСОВАНИЕ" : "ГОЛОСОВАНИЕ"} (${(r.turnIndex || 0) + 1}/${queue.length})</span>
        <div style="font-size:20px;font-weight:800;color:${myTurn ? "var(--mafia-pending, #ffd60a)" : "var(--text)"};margin-top:8px;">
          ${myTurn ? "Ваша очередь голосовать!" : `Сейчас голосует: ${esc(curName)}`}
        </div>
        <div style="font-size:12.5px;color:var(--text-sec);margin-top:4px;">Проголосовало: ${Object.keys(r.dayVotes || {}).length} из ${queue.length}</div>
        ${votingNomHtml}
      </div>
      ${
        !myTurn
          ? `<div class="glass-card" style="text-align:center;color:var(--text-sec);">${isMod ? "🎩 Вы ведущий - идёт голосование города." : me && !me.alive ? "👻 Вы - Призрак и не участвуете в голосовании." : myId === r.alibiPlayerId ? "У вас алиби от Ночной бабочки - вы не голосуете." : "Ожидайте своей очереди..."}</div>
             ${isMod && curVoterSkipBlocked ? `<button class="btn-gold" id="m-grant-skip" style="margin-top:8px;height:44px;font-size:13.5px;">🔓 Разрешить пропуск для ${esc(curName)}</button>` : ""}
             ${isMod && curId ? `<button class="btn-outline" id="m-force-vote-turn" style="margin-top:8px;height:42px;font-size:13px;border-color:rgba(245,158,11,0.5);color:#f59e0b;">⏭ Пропустить ход игрока ${esc(curName)} (если пропал)</button>` : ""}`
          : `
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${nominees.map((nid) => `<button class="btn-gold" data-mvote="${esc(nid)}">Изгнать: ${esc(r.players?.[nid]?.name || "?")}${nid === myId ? " (Вы)" : ""}</button>`).join("")}
              <button class="btn-outline" data-mvote="SKIP" ${canSkipVote ? "" : "disabled style='opacity:0.42;pointer-events:none;'"}>
                ${
                  onlySelfNominee
                    ? "Пропустить (вы единственный кандидат)"
                    : grantedToMe
                      ? "🔓 Пропустить (разрешено ведущим)"
                      : isRevote
                        ? "🚫 Пропуск недоступен при переголосовании"
                        : skipBlockedByRepeat
                          ? "🚫 Нельзя пропускать 2 дня подряд - выберите игрока"
                          : "Пропустить (никого не изгонять)"
                }
              </button>
            </div>
          `
      }
    `;
  } else if (r.phase === "VOTE_TIE") {
    bodyHtml = `
      <div class="glass-card" style="border-color:#ffd60a;text-align:center;">
        <span class="pill" style="color:#ffd60a;border-color:#ffd60a;">НИЧЬЯ ПО ГОЛОСАМ</span>
        <div style="margin-top:10px;line-height:1.45;">${esc(r.dayBanner)}</div>
      </div>
      ${
        isMod
          ? `
            <button class="btn-gold" id="m-revote">🔄 Провести переголосование</button>
            <button class="btn-outline" id="m-next-night" style="margin-top:10px;">🌙 Оставить всех и начать ночь ${(r.nightNumber || 0) + 1}</button>
          `
          : `<div style="text-align:center;color:var(--text-sec);">Ведущий решает: переголосование или переход к ночи...</div>`
      }
    `;
  } else if (r.phase === "EXILE_CHOICE") {
    const exiled = r.players?.[r.exiledPlayerId];
    const isExiled = myId === r.exiledPlayerId;
    bodyHtml = `
      <div class="glass-card" style="border-color:var(--crimson);text-align:center;">
        <span class="pill crimson">ИЗГНАНИЕ</span>
        <div style="margin-top:10px;font-weight:700;">${esc(r.dayBanner)}</div>
      </div>
      ${
        isExiled
          ? `
            <div style="text-align:center;margin-bottom:10px;font-weight:600;">Хотите показать свою карту всем игрокам?</div>
            <button class="btn-gold" id="m-show-card">🃏 Показать мою карту всем</button>
            <button class="btn-outline" id="m-hide-card" style="margin-top:10px;">🔒 Скрыть карту</button>
          `
          : `
            <div class="glass-card" style="text-align:center;color:var(--text-sec);">
              Ожидаем, пока ${esc(exiled?.name || "игрок")} решит - показывать карту или нет...
            </div>
            ${isMod ? `<button class="btn-outline" id="m-hide-card">Продолжить без показа карты (Ведущий)</button>` : ""}
          `
      }
    `;
  } else if (r.phase === "DAY_DONE") {
    const exiled = r.players?.[r.exiledPlayerId];
    const rev = exiled ? r.revealedRoles?.[exiled.id] : null;
    const ro = rev ? MAFIA_ROLES[rev] : null;
    bodyHtml = `
      <div class="glass-card gold" style="text-align:center;">
        <span class="pill">ИТОГ ДНЯ ${r.dayNumber}</span>
        <div style="margin-top:10px;">${esc(r.dayBanner || "День завершён.")}</div>
        ${
          ro
            ? (() => {
                const exArt = pickMafiaRoleArt(ro.id, `${r.code}:${exiled.id}`);
                return `${
                  exArt
                    ? `<div class="mafia-modal-art-wrap" style="border-color:${ro.color}88;max-width:210px;margin:12px auto 6px;"><img class="mafia-modal-art" src="${exArt}" alt="${esc(ro.title)}" /></div>`
                    : `<div style="font-size:52px;margin-top:12px;">${ro.emoji}</div>`
                }<div style="font-weight:800;color:${ro.color};margin-top:6px;">${esc(exiled.name)} открыл карту: ${ro.title}</div>`;
              })()
            : ""
        }
      </div>
      ${
        isMod
          ? `<button class="btn-gold" id="m-next-night">🌙 Начать ночь ${(r.nightNumber || 0) + 1}</button>`
          : `<div style="text-align:center;color:var(--text-sec);">Ожидаем, пока ведущий объявит ночь...</div>`
      }
    `;
  } else if (r.phase === "MODERATOR_DECISION") {
    bodyHtml = `
      <div class="glass-card" style="border-color:#ffd60a;text-align:center;">
        <span class="pill" style="color:#ffd60a;border-color:#ffd60a;">⚔️ ФИНАЛ 1 НА 1</span>
        <div style="font-size:21px;font-weight:800;color:var(--gold);margin-top:10px;">Мафия и Маньяк остались 1 на 1!</div>
        <div style="color:var(--text-sec);margin-top:6px;">
          ${isMod ? "Выберите, кому присудить победу в этой партии:" : "Ведущий решает, кто победил в финальной дуэли..."}
        </div>
      </div>
      ${
        isMod
          ? `
            <button class="btn-gold" id="m-pick-mafia">🔫 Победа Мафии</button>
            <button class="btn-outline" id="m-pick-maniac" style="margin-top:10px;border-color:#ff9800;color:#ff9800;">🔪 Победа Маньяка</button>
          `
          : ""
      }
    `;
  } else if (r.phase === "FINISHED") {
    const banner =
      r.winner === "civilians"
        ? "ПОБЕДА МИРНЫХ"
        : r.winner === "mafia"
          ? "ПОБЕДА МАФИИ"
          : r.winner === "maniac"
            ? "ПОБЕДА МАНЬЯКА"
            : r.winner === "draw"
              ? "🏚️ ГОРОД ОПУСТЕЛ..."
              : "ПАРТИЯ ЗАВЕРШЕНА";
    const accent =
      r.winner === "civilians"
        ? "#2ecc71"
        : r.winner === "mafia"
          ? "#e53935"
          : r.winner === "maniac"
            ? "#ff9800"
            : r.winner === "draw"
              ? "#94a3b8"
              : "#e8c872";
    bodyHtml = `
      <div class="glass-card" style="border-color:${accent};text-align:center;">
        <span class="pill" style="color:${accent};border-color:${accent};">${banner}</span>
        <div style="margin-top:12px;line-height:1.45;">${esc(r.winnerReason)}</div>
      </div>
      <div class="glass-card" style="padding:12px;">
        <div style="font-weight:800;font-size:15px;margin-bottom:4px;">🎭 Карты игроков и реакции</div>
        <div style="font-size:12px;color:var(--text-sec);margin-bottom:10px;">Нажмите на эмодзи под картой любого игрока или ведущего (1 реакция, можно менять)</div>
        <div class="mafia-end-grid">
          ${players
            .map((p) => {
              const roleKey = p.id === r.moderatorId ? "host_mod" : (p.role || "civilian");
              const ro = MAFIA_ROLES[roleKey] || MAFIA_ROLES.civilian;
              const art = pickMafiaRoleArt(roleKey, `${r.code}:${p.id}`);
              const targetReacts = r.endReactions?.[p.id] || {};
              const myPick = targetReacts[myId] || "";
              const isSelf = p.id === myId;
              const counts = {};
              Object.values(targetReacts).forEach((em) => {
                if (em) counts[em] = (counts[em] || 0) + 1;
              });
              return `
                <div class="mafia-end-card" style="border-color:${ro.color}66;">
                  <div class="mafia-end-card-art-wrap" style="border-color:${ro.color}88;">
                    ${art ? `<img src="${art}" class="mafia-end-card-art" alt="${esc(ro.title)}" />` : `<div style="font-size:34px;padding:18px 0;">${ro.emoji}</div>`}
                    <span class="mafia-end-role-badge" style="background:${ro.color};">${ro.emoji} ${ro.title}</span>
                    ${!p.alive && p.id !== r.moderatorId ? `<span class="mafia-end-dead-badge">☠️</span>` : ""}
                  </div>
                  <div class="mafia-end-card-nick" title="${esc(p.name)}">
                    <img src="${avatarImgSrc(p)}" class="profile-avatar-xs" style="width:18px;height:18px;" alt="" />
                    <span>${esc(p.name)}</span>
                  </div>
                  <div class="mafia-end-react-row">
                    ${END_REACTION_EMOJIS.map((em) => {
                      const cnt = counts[em] || 0;
                      const picked = myPick === em;
                      return `
                        <button type="button" class="mafia-end-react-btn ${picked ? "picked" : ""} ${isSelf ? "self" : ""}" data-mendreact="${esc(p.id)}|${em}" ${isSelf ? "disabled" : ""}>
                          <span class="mafia-end-react-em">${em}</span>
                          <span class="mafia-end-react-cnt">${cnt > 0 ? cnt : "&nbsp;"}</span>
                        </button>
                      `;
                    }).join("")}
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </div>
      <button class="btn-outline" id="m-open-history">📜 История всех ночей (${(r.history || []).length})</button>
      ${isHost || isMod ? `<button class="btn-gold" id="m-back-lobby" style="margin-top:10px;">🔄 Новая партия (в лобби)</button>` : ""}
    `;
  }

  const latestNightHist = (r.history || [])[(r.history || []).length - 1];
  const meJustDiedThisNight = Boolean(
    me && r.phase === "NIGHT_SUMMARY" && !isMod && (latestNightHist?.killedIds || []).includes(me.id)
  );
  const meIsKnownGhost = Boolean(me && !me.alive && !isMod && !meJustDiedThisNight);

  const myHeaderHtml = (() => {
    if (!me || r.phase === "LOBBY" || r.phase === "ROLE_SETUP") return "";
    const myRo = MAFIA_ROLES[me.role] || MAFIA_ROLES.civilian;
    const isGhost = meIsKnownGhost;
    const col = isGhost ? "#b388ff" : myRo.color;
    return `
      <div class="row-between" style="padding:8px 12px;border-radius:12px;margin-bottom:10px;background:${col}1f;border:1px solid ${col}77;gap:8px;">
        <span style="font-weight:700;font-size:13.5px;color:${col};">${isGhost ? "👻" : myRo.emoji} ${esc(me.name)} (${myRo.title})</span>
        <div style="display:flex;align-items:center;gap:6px;">
          ${isGhost ? `<span class="pill" style="color:#b388ff;border-color:#b388ff88;">👻 ПРИЗРАК</span>` : ""}
          ${r.phase !== "FINISHED" ? `<button class="chip" id="m-open-notebook" style="padding:4px 9px;font-size:12px;border-color:var(--gold-border);color:var(--gold);">📓 Блокнот</button>` : ""}
        </div>
      </div>
    `;
  })();

  const mafiaCornerHtml =
    r.phase !== "LOBBY" && r.phase !== "FINISHED"
      ? `<div class="topbar-settings-badge">
          <div>${r.autoModEnabled ? "🤖 Автовед." : `⚙ Вед.: ${r.hostIsModerator ? "Хост" : "Случ."}`}</div>
          <div>🃏 Вылет: ${
            (r.revealOnElimination || "choice") === "auto"
              ? "Авто"
              : (r.revealOnElimination || "choice") === "never"
                ? "Нет"
                : "По жел."
          }</div>
        </div>`
      : "";

  const autoTimerBannerHtml = (() => {
    if (!r.autoModEnabled || r.phase === "LOBBY" || r.phase === "FINISHED" || r.phase === "MODERATOR_DECISION") return "";
    const remMs = getAutoRemainingMs(r);
    const remSec = Math.ceil(remMs / 1000);
    const totalSec = Math.max(1, Number(r.autoTimerTotalSec || 30));
    const pct = Math.max(0, Math.min(100, (remMs / (totalSec * 1000)) * 100));
    const mm = Math.floor(remSec / 60);
    const ss = String(remSec % 60).padStart(2, "0");
    const timerCol = r.autoTimerPaused ? "#f59e0b" : remSec <= 5 ? "#ff4d5a" : remSec <= 10 ? "#fb923c" : "var(--gold)";
    const canPause = isHost || isMod;
    return `
      <div class="glass-card" style="padding:10px 12px;margin-bottom:10px;border-color:rgba(232,200,114,0.45);">
        <div class="row-between" style="gap:8px;margin-bottom:6px;">
          <span style="font-size:12px;font-weight:800;color:var(--text-sec);">🤖 Таймер Автоведущего</span>
          <span id="m-auto-timer-text" style="font-size:17px;font-weight:900;font-variant-numeric:tabular-nums;color:${timerCol};">
            ${r.autoTimerPaused ? `⏸ ПАУЗА (${mm}:${ss})` : `${mm}:${ss}`}
          </span>
        </div>
        <div style="height:6px;border-radius:99px;background:rgba(255,255,255,0.1);overflow:hidden;">
          <div id="m-auto-timer-bar" style="height:100%;width:${pct.toFixed(1)}%;background:${timerCol};transition:width 0.15s linear;"></div>
        </div>
        ${
          canPause
            ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
                <button type="button" class="chip" id="m-auto-pause" style="flex:1;justify-content:center;font-weight:800;border-color:${r.autoTimerPaused ? "#4ade80" : "#f59e0b"};color:${r.autoTimerPaused ? "#4ade80" : "#f59e0b"};">
                  ${r.autoTimerPaused ? "▶ Продолжить" : "⏸ Пауза"}
                </button>
                <button type="button" class="chip" id="m-auto-plus15" style="font-weight:700;">⏱ +15с</button>
                ${
                  isMod
                    ? `<button type="button" class="chip" id="m-auto-repeat" style="font-weight:700;">🔊 Повтор</button>
                       <button type="button" class="chip" id="m-auto-reset" style="font-weight:700;">↺ Сброс</button>
                       <button type="button" class="chip" id="m-auto-skip" style="font-weight:700;border-color:rgba(245,158,11,0.55);color:#f59e0b;">⏭ Далее</button>`
                    : ""
                }
              </div>`
            : ""
        }
      </div>
    `;
  })();

  const hadChatFocus = document.activeElement?.id === "m-night-chat-inp" || mafiaState.keepChatFocus;
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="m-leave">←</button>
        <div>
          <div class="topbar-sub">${esc(phaseLabels[r.phase] || "Мафия")}</div>
          <div class="topbar-title">Код: ${esc(r.code)}</div>
        </div>
        ${mafiaCornerHtml}
      </div>
      ${myHeaderHtml}
      ${autoTimerBannerHtml}
      ${
        String(myId || "").startsWith("spec_") && r.phase !== "LOBBY"
          ? `
          <div class="glass-card gold" style="padding:8px 12px;margin-bottom:8px;text-align:center;font-size:12.5px;font-weight:800;color:var(--gold);">
            👁 РЕЖИМ НАБЛЮДАТЕЛЯ - вы видите все роли и хронику
          </div>
          <div class="grid-2" style="margin-bottom:12px;">
            <button class="btn-outline" id="m-top-roles" style="height:40px;font-size:13px;border-color:var(--gold-border);color:var(--gold);">🎩 Все роли</button>
            <button class="btn-outline" id="m-top-history" style="height:40px;font-size:13px;border-color:var(--gold-border);color:var(--gold);">📜 Хроника (${(r.history || []).length})</button>
          </div>
        `
          : isMod && !r.autoModEnabled && r.phase !== "LOBBY" && r.phase !== "ROLE_SETUP" && r.phase !== "FINISHED"
            ? r.phase === "NIGHT_SUMMARY"
              ? `
                <div style="margin-bottom:12px;">
                  <button class="btn-outline" id="m-top-history" style="width:100%;height:40px;font-size:13px;border-color:var(--gold-border);color:var(--gold);">📜 История (${(r.history || []).length})</button>
                </div>
              `
              : `
                <div class="grid-2" style="margin-bottom:12px;">
                  <button class="btn-outline" id="m-top-roles" style="height:40px;font-size:13px;border-color:var(--gold-border);color:var(--gold);">🎩 Список ролей</button>
                  <button class="btn-outline" id="m-top-history" style="height:40px;font-size:13px;border-color:var(--gold-border);color:var(--gold);">📜 История (${(r.history || []).length})</button>
                </div>
              `
            : meIsKnownGhost && r.phase !== "LOBBY" && r.phase !== "ROLE_SETUP" && r.phase !== "FINISHED"
              ? `
              <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
                <button class="btn-outline" id="m-top-history" style="flex:1;min-width:130px;height:40px;font-size:13px;border-color:#b388ff;color:#b388ff;">📜 История (${(r.history || []).length})</button>
                ${
                  ["DAY", "NOMINATION", "VOTING", "DAY_DONE"].includes(r.phase) && (r.revealOnElimination || "choice") === "choice" && !r.revealedRoles?.[me.id]
                    ? `<button class="btn-outline" id="m-ghost-reveal-top" style="flex:1;min-width:155px;height:40px;font-size:13px;border-color:var(--gold-border);color:var(--gold);">🃏 Показать карту всем</button>`
                    : ""
                }
              </div>
            `
              : me && !isMod && r.phase !== "LOBBY" && r.phase !== "ROLE_SETUP" && r.phase !== "FINISHED" && (r.phase === "NIGHT_SUMMARY" ? Math.max(0, (r.history || []).length - 1) : (r.history || []).length) > 0
                ? `
                <div style="margin-bottom:12px;">
                  <button class="btn-outline" id="m-top-history" style="width:100%;height:40px;font-size:13px;border-color:var(--gold-border);color:var(--gold);">📜 История (${r.phase === "NIGHT_SUMMARY" ? Math.max(0, (r.history || []).length - 1) : (r.history || []).length})</button>
                </div>
              `
                : ""
      }
      ${(() => {
        if (!["DAY", "NOMINATION", "VOTING", "DAY_DONE"].includes(r.phase)) return "";
        const curDay = Number(r.dayNumber || 1);
        const revTodayIds = Object.entries(r.revealedRolesDay || {})
          .filter(([, dNum]) => Number(dNum) === curDay)
          .map(([pid]) => pid)
          .filter((pid) => r.revealedRoles?.[pid] && r.players?.[pid]);
        if (!revTodayIds.length) return "";
        const count = revTodayIds.length;
        return `
          <div class="glass-card" style="border-color:var(--gold-border);padding:12px;margin-bottom:12px;text-align:center;">
            <div style="font-size:12px;font-weight:900;color:var(--gold);margin-bottom:8px;">
              🃏 ${count === 1 ? `${esc(r.players[revTodayIds[0]].name)} спалил(а) свою карту!` : `Игроки спалили свои карты сегодня (${count})!`}
            </div>
            <div style="display:flex;flex-wrap:nowrap;gap:8px;justify-content:center;align-items:stretch;">
              ${revTodayIds.map((pid) => {
                const p = r.players[pid];
                const roleId = r.revealedRoles[pid];
                const ro = MAFIA_ROLES[roleId] || MAFIA_ROLES.civilian;
                const art = pickMafiaRoleArt(roleId, `${r.code}:${pid}`);
                return `
                  <div style="flex:${count === 1 ? "0 0 132px" : "1 1 0"};min-width:0;max-width:${count === 1 ? "132px" : "120px"};display:flex;flex-direction:column;align-items:center;gap:4px;">
                    <div style="width:100%;aspect-ratio:3/4;border-radius:10px;overflow:hidden;border:2px solid ${ro.color};background:#0b0b12;box-shadow:0 4px 12px ${ro.color}44;">
                      ${art ? `<img src="${art}" style="width:100%;height:100%;object-fit:cover;display:block;" alt="${esc(ro.title)}" />` : `<div style="width:100%;height:100%;display:grid;place-items:center;font-size:28px;">${ro.emoji}</div>`}
                    </div>
                    <div style="font-size:${count >= 3 ? "10px" : "11px"};font-weight:900;color:${ro.color};line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;">${ro.emoji} ${esc(ro.title)}</div>
                    <div style="font-size:${count >= 3 ? "9.5px" : "10.5px"};color:var(--text-sec);line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;">${esc(p.name)}</div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        `;
      })()}
      ${bodyHtml}
    </div>
  `;

  document.getElementById("m-leave").onclick = () => {
    deps.showExitConfirmModal(() => mafiaLeaveRoom(!deps.hasActiveHub?.() && r.phase !== "LOBBY"));
  };
  const openNb = document.getElementById("m-open-notebook");
  if (openNb) openNb.onclick = () => showMafiaNotebookModal(r);
  const topRoles = document.getElementById("m-top-roles");
  if (topRoles) topRoles.onclick = () => showMafiaRolesModal(r);
  const topHist = document.getElementById("m-top-history");
  if (topHist) topHist.onclick = () => showMafiaHistoryModal(r, isMod || String(myId || "").startsWith("spec_") || meIsKnownGhost || r.phase === "FINISHED");
  const openHist = document.getElementById("m-open-history");
  if (openHist) openHist.onclick = () => showMafiaHistoryModal(r, isMod || Boolean(me && !me.alive) || r.phase === "FINISHED");
  const ghostRevealTop = document.getElementById("m-ghost-reveal-top");
  if (ghostRevealTop && me && !me.alive && ["DAY", "NOMINATION", "VOTING", "DAY_DONE"].includes(r.phase)) {
    ghostRevealTop.onclick = async () => {
      if (r.revealedRoles?.[me.id]) return;
      const rev = { ...(r.revealedRoles || {}), [me.id]: me.role };
      const revDay = { ...(r.revealedRolesDay || {}), [me.id]: Number(r.dayNumber || 1) };
      const ts = nextTs(r.updatedAt);
      mafiaState.writeEpoch = (mafiaState.writeEpoch || 0) + 1;
      mafiaState.inFlightWrites += 1;
      mafiaState.room = { ...r, revealedRoles: rev, revealedRolesDay: revDay, updatedAt: ts };
      renderHostApp();
      try {
        await fbReq("PUT", `/rooms/mafia_${r.code}/revealedRoles/${me.id}.json`, me.role);
        await fbReq("PUT", `/rooms/mafia_${r.code}/revealedRolesDay/${me.id}.json`, Number(r.dayNumber || 1));
        await fbReq("PUT", `/rooms/mafia_${r.code}/updatedAt.json`, ts).catch(() => {});
      } catch {} finally {
        mafiaState.inFlightWrites = Math.max(0, mafiaState.inFlightWrites - 1);
      }
    };
  }

  const assignRestBtn = document.getElementById("m-assign-rest-random");
  if (assignRestBtn && r.phase === "ROLE_SETUP" && isMod) {
    assignRestBtn.onclick = () => {
      const nonMods = players.filter((p) => p.id !== r.moderatorId);
      const quotas = {};
      rolesForPlayerCount(players.length).forEach((rid) => { quotas[rid] = (quotas[rid] || 0) + 1; });
      const used = {};
      Object.values(mafiaState.manualAssignments || {}).forEach((rid) => {
        if (rid) used[rid] = (used[rid] || 0) + 1;
      });
      const pool = [];
      Object.entries(quotas).forEach(([rid, need]) => {
        const rem = Math.max(0, need - (used[rid] || 0));
        for (let i = 0; i < rem; i++) pool.push(rid);
      });
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      const nextMap = { ...(mafiaState.manualAssignments || {}) };
      nonMods.forEach((p) => {
        if (!nextMap[p.id] && pool.length) nextMap[p.id] = pool.pop();
      });
      mafiaState.manualAssignments = nextMap;
      renderHostApp();
    };
  }

  const chatList = document.getElementById("m-night-chat-list");
  if (chatList) chatList.scrollTop = chatList.scrollHeight;
  const chatInp = document.getElementById("m-night-chat-inp");
  const chatSend = document.getElementById("m-night-chat-send");
  if (chatInp) {
    if (hadChatFocus) {
      mafiaState.keepChatFocus = false;
      chatInp.focus();
      try { chatInp.setSelectionRange(chatInp.value.length, chatInp.value.length); } catch {}
    }
    chatInp.oninput = (e) => { mafiaState.chatDraft = e.target.value; };
    const sendChat = async () => {
      const txt = (chatInp.value || "").trim();
      if (!txt) { chatInp.focus(); return; }
      mafiaState.chatDraft = "";
      mafiaState.keepChatFocus = true;
      chatInp.value = "";
      const nextChat = [
        ...(r.nightChat || []),
        {
          id: "c_" + Date.now().toString(36),
          night: Number(r.nightNumber || 1),
          senderId: myId,
          senderName: me?.name || "Мафия",
          isMod: false,
          text: txt.slice(0, 120),
          ts: Date.now(),
        },
      ].slice(-40);
      await patchMafiaRoom({ nightChat: nextChat });
    };
    if (chatSend) {
      chatSend.onmousedown = (e) => e.preventDefault();
      chatSend.onclick = sendChat;
    }
    chatInp.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        sendChat();
      }
    };
  }

  const copyEl = document.getElementById("m-copy-code");
  if (copyEl) {
    copyEl.onclick = async () => {
      const ok = await copyTextSafe(r.code);
      if (ok) {
        mafiaState.copiedCode = true;
        renderHostApp();
      } else {
        showTopToast("Не удалось скопировать", "crimson");
      }
    };
  }
  const mQrBtn = document.getElementById("m-show-qr");
  if (mQrBtn) mQrBtn.onclick = () => deps.openQrRoomModal?.(r.code, "mafia");
  appEl.querySelectorAll("[data-mlobby-pid]").forEach((row) => {
    row.onclick = (e) => {
      if (e.target.closest("[data-mkick]")) return;
      const p = players.find((pl) => pl.id === row.dataset.mlobbyPid);
      if (p) openLobbyPlayerActionsModal(p);
    };
  });
  if (r.phase === "LOBBY") {
    bindLobbyFriendsInvite(appEl, { code: r.code, mode: "mafia" });
  }
  appEl.querySelectorAll("[data-mkick]").forEach((btn) => {
    btn.onclick = async () => {
      const tid = btn.dataset.mkick;
      const np = { ...(r.players || {}) };
      delete np[tid];
      const ts = nextTs(r.updatedAt);
      mafiaState.writeEpoch += 1;
      mafiaState.inFlightWrites += 1;
      mafiaState.room = { ...r, players: np, updatedAt: ts };
      renderHostApp();
      try {
        await fbReq("DELETE", `/rooms/mafia_${r.code}/players/${tid}.json`);
        await fbReq("PUT", `/rooms/mafia_${r.code}/updatedAt.json`, ts);
      } catch {} finally {
        mafiaState.inFlightWrites = Math.max(0, mafiaState.inFlightWrites - 1);
      }
    };
  });
  const togAutoMod = document.getElementById("m-toggle-automod");
  if (togAutoMod && isHost && !r.hostIsModerator) {
    togAutoMod.onclick = () => {
      const nextOn = !r.autoModEnabled;
      patchMafiaRoom({
        autoModEnabled: nextOn,
        hostIsModerator: nextOn ? false : r.hostIsModerator,
        autoModId: nextOn ? (r.autoModId && r.players?.[r.autoModId] ? r.autoModId : r.hostId) : r.autoModId || "",
      });
    };
  }
  const togAutoFake = document.getElementById("m-toggle-autofake");
  if (togAutoFake && isHost) {
    togAutoFake.onclick = () => patchMafiaRoom({ autoFakeDeadRoleTurns: r.autoFakeDeadRoleTurns === false ? true : false });
  }
  if (isHost) {
    appEl.querySelectorAll("[data-mautodev]").forEach((btn) => {
      btn.onclick = () => patchMafiaRoom({ autoModId: btn.dataset.mautodev });
    });
    appEl.querySelectorAll("[data-mautotimer]").forEach((btn) => {
      btn.onclick = () => {
        const [k, v] = String(btn.dataset.mautotimer || "").split(":");
        const num = parseInt(v, 10);
        if (k && !Number.isNaN(num)) patchMafiaRoom({ [k]: num });
      };
    });
    appEl.querySelectorAll("[data-mautocustom]").forEach((inp) => {
      inp.onchange = () => {
        const k = inp.dataset.mautocustom;
        const minV = parseInt(inp.min || "1", 10);
        const maxV = parseInt(inp.max || "600", 10);
        const val = Math.max(minV, Math.min(maxV, parseInt(inp.value, 10) || minV));
        inp.value = String(val);
        patchMafiaRoom({ [k]: val });
      };
    });
  }
  const autoPauseBtn = document.getElementById("m-auto-pause");
  if (autoPauseBtn && (isHost || isMod)) autoPauseBtn.onclick = () => toggleAutoTimerPause();
  const autoPlus15Btn = document.getElementById("m-auto-plus15");
  if (autoPlus15Btn && (isHost || isMod)) autoPlus15Btn.onclick = () => addAutoTimerSeconds(15);
  const autoResetBtn = document.getElementById("m-auto-reset");
  if (autoResetBtn && isMod) autoResetBtn.onclick = () => resetAutoTimer();
  const autoRepeatBtn = document.getElementById("m-auto-repeat");
  if (autoRepeatBtn && isMod) {
    autoRepeatBtn.onclick = () => patchMafiaRoom({ autoRepeatNonce: Number(r.autoRepeatNonce || 0) + 1 });
  }
  const autoSkipBtn = document.getElementById("m-auto-skip");
  if (autoSkipBtn && isMod) {
    autoSkipBtn.onclick = () => {
      const cur = mafiaState.room;
      if (cur && cur.autoModEnabled) advanceAutoModPhase(cur);
    };
  }
  appEl.querySelectorAll("[data-mendreact]").forEach((btn) => {
    btn.onclick = async () => {
      if (btn.disabled) return;
      const [tid, emoji] = String(btn.dataset.mendreact || "").split("|");
      if (!tid || !emoji || tid === myId) return;
      const cur = mafiaState.room;
      if (!cur) return;
      const curTargetMap = { ...(cur.endReactions?.[tid] || {}) };
      const removing = curTargetMap[myId] === emoji;
      if (removing) delete curTargetMap[myId];
      else curTargetMap[myId] = emoji;
      const nextEnd = { ...(cur.endReactions || {}), [tid]: curTargetMap };
      const ts = nextTs(cur.updatedAt);
      mafiaState.writeEpoch += 1;
      mafiaState.inFlightWrites += 1;
      mafiaState.room = { ...cur, endReactions: nextEnd, updatedAt: ts };
      renderHostApp();
      try {
        if (removing) {
          await fbReq("DELETE", `/rooms/mafia_${cur.code}/endReactions/${tid}/${myId}.json`);
        } else {
          await fbReq("PUT", `/rooms/mafia_${cur.code}/endReactions/${tid}/${myId}.json`, emoji);
        }
        await fbReq("PUT", `/rooms/mafia_${cur.code}/updatedAt.json`, ts);
      } catch {} finally {
        mafiaState.inFlightWrites = Math.max(0, mafiaState.inFlightWrites - 1);
      }
    };
  });
  const togHost = document.getElementById("m-toggle-hostmod");
  if (togHost && isHost && !r.autoModEnabled) {
    togHost.onclick = () => {
      const nextHostMod = !r.hostIsModerator;
      patchMafiaRoom({ hostIsModerator: nextHostMod, autoModEnabled: nextHostMod ? false : r.autoModEnabled });
    };
  }
  if (isHost) {
    appEl.querySelectorAll("[data-mreveal]").forEach((btn) => {
      btn.onclick = () => {
        const mode = btn.dataset.mreveal;
        if (!mode || mode === (r.revealOnElimination || "choice")) return;
        patchMafiaRoom({ revealOnElimination: mode });
      };
    });
  }
  const ghostRevealBtn = document.getElementById("m-ghost-reveal");
  if (ghostRevealBtn && me && !me.alive) {
    ghostRevealBtn.onclick = async () => {
      const ts = nextTs(r.updatedAt);
      const rev = { ...(r.revealedRoles || {}), [me.id]: me.role };
      mafiaState.writeEpoch += 1;
      mafiaState.inFlightWrites += 1;
      mafiaState.room = { ...r, revealedRoles: rev, updatedAt: ts };
      renderHostApp();
      try {
        await fbReq("PUT", `/rooms/mafia_${r.code}/revealedRoles/${me.id}.json`, me.role);
        await fbReq("PUT", `/rooms/mafia_${r.code}/updatedAt.json`, ts);
      } catch {} finally {
        mafiaState.inFlightWrites = Math.max(0, mafiaState.inFlightWrites - 1);
      }
    };
  }
  const startLobby = document.getElementById("m-start-lobby");
  if (startLobby) {
    startLobby.onclick = (ev) => {
      const launch = () => {
        const ids = Object.keys(r.players || {});
        const isAuto = Boolean(r.autoModEnabled);
        if (ids.length < (isAuto ? 5 : 4)) return;
        const modId = isAuto
          ? (r.autoModId && r.players?.[r.autoModId] ? r.autoModId : r.hostId)
          : r.hostIsModerator
            ? r.hostId
            : ids[Math.floor(Math.random() * ids.length)];
        const up = {};
        if (isAuto) {
          const nonMods = ids.filter((id) => id !== modId);
          const pool = rolesForPlayerCount(ids.length).filter((x) => x !== "host_mod");
          for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
          }
          Object.entries(r.players || {}).forEach(([id, p]) => {
            up[id] = { ...p, role: id === modId ? "host_mod" : "", alive: true, elimNote: "" };
          });
          nonMods.forEach((pid, i) => {
            up[pid] = { ...up[pid], role: pool[i] || "civilian", alive: true };
          });
        } else {
          Object.entries(r.players || {}).forEach(([id, p]) => {
            up[id] = { ...p, role: id === modId ? "host_mod" : "", alive: true, elimNote: "" };
          });
        }
        mafiaState.manualMode = false;
        mafiaState.manualAssignments = {};
        mafiaState.autoLastAnnounceKey = "";
        mafiaState.autoLastNightRole = "";
        mafiaState.autoAdvancingKey = "";
        putMafiaRoom({
          ...r,
          phase: isAuto ? "ROLE_REVEAL" : "ROLE_SETUP",
          moderatorId: modId,
          manualRoles: false,
          players: up,
          endReactions: {},
          autoTimerPaused: false,
          autoTimerRemainingMs: 0,
          autoFakeEndMs: 0,
          nightNumber: 0,
          dayNumber: 0,
          activeNightRole: "",
          pendingTargets: {},
          confirmedTargets: {},
          lastActionFeedback: {},
          lastActionColor: {},
          turnQueue: [],
          turnIndex: 0,
          nominees: [],
          dayVotes: {},
          tieCandidates: [],
          isRevote: false,
          skipCooldownIds: [],
          skipGrantedIds: [],
          exiledPlayerId: "",
          dayBanner: "",
          nightCommissarActor: "",
          nightCommissarTarget: "",
          nightCommissarIsMafia: false,
          nightMafiaActors: [],
          nightMafiaTarget: "",
          nightDoctorActor: "",
          nightDoctorTarget: "",
          nightButterflyActor: "",
          nightButterflyTarget: "",
          nightManiacActor: "",
          nightManiacTarget: "",
          history: [],
          revealedRoles: {},
          winner: "",
          winnerReason: "",
          alibiPlayerId: "",
          commissarChecks: {},
          lastDoctorTarget: "",
          lastButterflyTarget: "",
          updatedAt: Date.now(),
        });
      };
      if (deps?.triggerWaterDropTransition) deps.triggerWaterDropTransition(ev, launch);
      else launch();
    };
  }
  const togMan = document.getElementById("m-toggle-manual");
  if (togMan) {
    togMan.onclick = () => {
      mafiaState.manualMode = !mafiaState.manualMode;
      renderHostApp();
    };
  }
  appEl.querySelectorAll("[data-massign]").forEach((btn) => {
    btn.onclick = () => {
      if (btn.disabled) return;
      const [pid, rid] = btn.dataset.massign.split(":");
      if (mafiaState.manualAssignments[pid] === rid) {
        delete mafiaState.manualAssignments[pid];
      } else {
        mafiaState.manualAssignments[pid] = rid;
      }
      renderHostApp();
    };
  });
  const confRoles = document.getElementById("m-confirm-roles");
  if (confRoles) {
    confRoles.onclick = (ev) => {
      const launch = () => {
        const nonMods = Object.keys(r.players || {}).filter((id) => id !== r.moderatorId);
        const up = { ...(r.players || {}) };
        up[r.moderatorId] = { ...up[r.moderatorId], role: "host_mod", alive: true };
        if (mafiaState.manualMode) {
          nonMods.forEach((pid) => {
            up[pid] = { ...up[pid], role: mafiaState.manualAssignments[pid] || "civilian", alive: true };
          });
        } else {
          const pool = rolesForPlayerCount(Object.keys(up).length).filter((x) => x !== "host_mod");
          for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
          }
          nonMods.forEach((pid, i) => {
            up[pid] = { ...up[pid], role: pool[i] || "civilian", alive: true };
          });
        }
        putMafiaRoom({ ...r, phase: "ROLE_REVEAL", manualRoles: mafiaState.manualMode, players: up, updatedAt: Date.now() });
      };
      if (deps?.triggerWaterDropTransition) deps.triggerWaterDropTransition(ev, launch);
      else launch();
    };
  }
  const startNightFn = () => {
    const nextN = (r.nightNumber || 0) + 1;
    const first = nextAliveNightRole(r, null);
    const base = {
      ...r,
      phase: "NIGHT",
      nightNumber: nextN,
      activeNightRole: first,
      pendingTargets: {},
      confirmedTargets: {},
      nightCommissarActor: "",
      nightCommissarTarget: "",
      nightCommissarIsMafia: false,
      nightMafiaActors: [],
      nightMafiaTarget: "",
      nightDoctorActor: "",
      nightDoctorTarget: "",
      nightButterflyActor: "",
      nightButterflyTarget: "",
      nightManiacActor: "",
      nightManiacTarget: "",
      lastActionFeedback: {},
      lastActionColor: {},
      exiledPlayerId: "",
      dayBanner: "",
      updatedAt: Date.now(),
    };
    putMafiaRoom(first ? base : resolveNight(base));
  };
  const startNightBtn = document.getElementById("m-start-night") || document.getElementById("m-next-night");
  if (startNightBtn) startNightBtn.onclick = startNightFn;

  const finishNightTurnBtn = document.getElementById("m-finish-night-turn");
  if (finishNightTurnBtn) {
    finishNightTurnBtn.onclick = () => {
      const cur = mafiaState.room;
      if (!cur || cur.moderatorId !== myId || cur.phase !== "NIGHT") return;
      const nr = nextAliveNightRole(cur, cur.activeNightRole);
      const nextRoom = nr
        ? { ...cur, activeNightRole: nr, pendingTargets: {}, confirmedTargets: {}, updatedAt: Date.now() }
        : resolveNight(cur);
      putMafiaRoom(nextRoom);
    };
  }
  const forceNightTurnBtn = document.getElementById("m-force-night-turn");
  if (forceNightTurnBtn) {
    forceNightTurnBtn.onclick = () => {
      showSelfConfirmModal(
        "Пропустить ход роли?",
        "Живой игрок ещё не подтвердил выбор. Завершить ход этой роли принудительно (действие не выполнится)?",
        () => {
          const cur = mafiaState.room;
          if (!cur || cur.moderatorId !== myId || cur.phase !== "NIGHT") return;
          const nr = nextAliveNightRole(cur, cur.activeNightRole);
          const nextRoom = nr
            ? { ...cur, activeNightRole: nr, pendingTargets: {}, confirmedTargets: {}, updatedAt: Date.now() }
            : resolveNight(cur);
          putMafiaRoom(nextRoom);
        }
      );
    };
  }
  const forceNomTurnBtn = document.getElementById("m-force-nom-turn");
  if (forceNomTurnBtn) {
    forceNomTurnBtn.onclick = () => {
      const cur = mafiaState.room;
      const q = cur?.turnQueue || [];
      const curPlayerName = cur?.players?.[q[cur?.turnIndex || 0]]?.name || "игрока";
      showSelfConfirmModal(
        "Пропустить ход игрока?",
        `Пропустить выставление за игрока ${curPlayerName} и передать очередь дальше?`,
        () => {
          const latest = mafiaState.room;
          if (!latest || latest.moderatorId !== myId || latest.phase !== "NOMINATION") return;
          const curNom = [...(latest.nominees || [])];
          const nextIdx = (latest.turnIndex || 0) + 1;
          if (nextIdx < (latest.turnQueue || []).length) {
            putMafiaRoom({ ...latest, nominees: curNom, turnIndex: nextIdx, updatedAt: Date.now() });
          } else if (!curNom.length) {
            putMafiaRoom({ ...latest, phase: "DAY_DONE", nominees: [], dayBanner: "Никто не был выставлен на голосование - город засыпает.", updatedAt: Date.now() });
          } else {
            putMafiaRoom({ ...latest, phase: "VOTING", nominees: curNom, turnIndex: 0, dayVotes: {}, isRevote: false, skipGrantedIds: [], updatedAt: Date.now() });
          }
        }
      );
    };
  }
  const grantSkipBtn = document.getElementById("m-grant-skip");
  if (grantSkipBtn) {
    grantSkipBtn.onclick = () => {
      const cur = mafiaState.room;
      if (!cur || cur.moderatorId !== myId || cur.phase !== "VOTING") return;
      const curVoterId = (cur.turnQueue || [])[cur.turnIndex || 0];
      if (!curVoterId) return;
      const nextGranted = [...new Set([...(cur.skipGrantedIds || []), curVoterId])];
      const nextCooldown = (cur.skipCooldownIds || []).filter((id) => id !== curVoterId);
      putMafiaRoom({ ...cur, skipGrantedIds: nextGranted, skipCooldownIds: nextCooldown, updatedAt: Date.now() });
    };
  }
  const forceVoteTurnBtn = document.getElementById("m-force-vote-turn");
  if (forceVoteTurnBtn) {
    forceVoteTurnBtn.onclick = () => {
      const cur = mafiaState.room;
      const q = cur?.turnQueue || [];
      const curPlayerName = cur?.players?.[q[cur?.turnIndex || 0]]?.name || "игрока";
      showSelfConfirmModal(
        "Пропустить голос игрока?",
        `Пропустить очередь игрока ${curPlayerName} без учёта его голоса и перейти к следующему?`,
        () => {
          const latest = mafiaState.room;
          if (!latest || latest.moderatorId !== myId || latest.phase !== "VOTING") return;
          const nextIdx = (latest.turnIndex || 0) + 1;
          if (nextIdx < (latest.turnQueue || []).length) {
            putMafiaRoom({ ...latest, turnIndex: nextIdx, updatedAt: Date.now() });
          } else {
            putMafiaRoom(resolveDayVotes(latest));
          }
        }
      );
    };
  }

  appEl.querySelectorAll("[data-mpick]").forEach((row) => {
    const tid = row.dataset.mpick;
    if (!tid) return;
    row.onclick = async () => {
      const ts = nextTs(r.updatedAt);
      const np = { ...(r.pendingTargets || {}), [myId]: tid };
      const nc = { ...(r.confirmedTargets || {}) };
      const clearedConfirm = nc[myId] && nc[myId] !== tid;
      if (clearedConfirm) delete nc[myId];
      mafiaState.writeEpoch += 1;
      mafiaState.inFlightWrites += 1;
      mafiaState.room = { ...r, pendingTargets: np, confirmedTargets: nc, updatedAt: ts };
      renderHostApp();
      try {
        await fbReq("PUT", `/rooms/mafia_${r.code}/pendingTargets/${myId}.json`, tid);
        if (clearedConfirm) {
          await fbReq("DELETE", `/rooms/mafia_${r.code}/confirmedTargets/${myId}.json`).catch(() => {});
        }
        await fbReq("PUT", `/rooms/mafia_${r.code}/updatedAt.json`, ts);
      } catch {} finally {
        mafiaState.inFlightWrites = Math.max(0, mafiaState.inFlightWrites - 1);
      }
    };
  });
  const confNight = document.getElementById("m-confirm-night");
  if (confNight) {
    confNight.onclick = () => {
      const tid = r.pendingTargets?.[myId];
      if (!tid) return;
      if (me?.role === "mafia" && tid === myId) {
        showSelfConfirmModal(
          "Выбор против себя",
          "Вы выбрали самого себя в качестве цели Мафии! Вы точно уверены?",
          () => mafiaConfirmNightChoice(tid)
        );
      } else {
        mafiaConfirmNightChoice(tid);
      }
    };
  }
  const startDayBtn = document.getElementById("m-start-day");
  if (startDayBtn) {
    startDayBtn.onclick = () => {
      const rolesBox = document.getElementById("m-mod-summary-roles");
      const goDay = () =>
        putMafiaRoom({
          ...r,
          phase: "DAY",
          dayNumber: (r.dayNumber || 0) + 1,
          nominees: [],
          dayVotes: {},
          tieCandidates: [],
          isRevote: false,
          skipGrantedIds: [],
          exiledPlayerId: "",
          dayBanner: "",
          updatedAt: Date.now(),
        });
      if (rolesBox) {
        startDayBtn.disabled = true;
        rolesBox.style.transformOrigin = "top left";
        rolesBox.style.transform = "scale(0.15) translateY(-55px)";
        rolesBox.style.opacity = "0";
        setTimeout(goDay, 270);
      } else {
        goDay();
      }
    };
  }
  const startVotBtn = document.getElementById("m-start-voting");
  if (startVotBtn) {
    startVotBtn.onclick = () => {
      const q = buildVotingQueue(r);
      if (!q.length) {
        putMafiaRoom({ ...r, phase: "DAY_DONE", dayBanner: "Нет игроков, которые могут голосовать.", updatedAt: Date.now() });
      } else {
        putMafiaRoom({ ...r, phase: "NOMINATION", turnQueue: q, turnIndex: 0, nominees: [], dayVotes: {}, tieCandidates: [], updatedAt: Date.now() });
      }
    };
  }
  appEl.querySelectorAll("[data-mnom]").forEach((btn) => {
    btn.onclick = () => {
      const tid = btn.dataset.mnom || "";
      const curNom = [...(r.nominees || [])];
      if (tid && !curNom.includes(tid)) curNom.push(tid);
      const nextIdx = (r.turnIndex || 0) + 1;
      if (nextIdx < (r.turnQueue || []).length) {
        putMafiaRoom({ ...r, nominees: curNom, turnIndex: nextIdx, updatedAt: Date.now() });
      } else if (!curNom.length) {
        putMafiaRoom({ ...r, phase: "DAY_DONE", nominees: [], dayBanner: "Никто не был выставлен на голосование - город засыпает.", updatedAt: Date.now() });
      } else {
        putMafiaRoom({ ...r, phase: "VOTING", nominees: curNom, turnIndex: 0, dayVotes: {}, isRevote: false, updatedAt: Date.now() });
      }
    };
  });
  appEl.querySelectorAll("[data-mvote]").forEach((btn) => {
    btn.onclick = () => {
      const choice = btn.dataset.mvote;
      if (choice === "SKIP" && !canPlayerSkipVote(r, myId)) return;
      const submitVote = () => {
        const newVotes = { ...(r.dayVotes || {}), [myId]: choice };
        const nextIdx = (r.turnIndex || 0) + 1;
        if (nextIdx < (r.turnQueue || []).length) {
          putMafiaRoom({ ...r, dayVotes: newVotes, turnIndex: nextIdx, updatedAt: Date.now() });
        } else {
          putMafiaRoom(resolveDayVotes({ ...r, dayVotes: newVotes }));
        }
      };
      if (choice === myId) {
        showSelfConfirmModal(
          "Голос за себя",
          "Вы голосуете за изгнание самого себя! Вы точно уверены?",
          submitVote
        );
      } else {
        submitVote();
      }
    };
  });
  const revoteBtn = document.getElementById("m-revote");
  if (revoteBtn) {
    revoteBtn.onclick = () => {
      const q = buildVotingQueue(r);
      putMafiaRoom({
        ...r,
        phase: "VOTING",
        nominees: (r.tieCandidates || []).length ? r.tieCandidates : r.nominees || [],
        turnQueue: q,
        turnIndex: 0,
        dayVotes: {},
        tieCandidates: [],
        isRevote: true,
        skipGrantedIds: [],
        updatedAt: Date.now(),
      });
    };
  }
  const respondExile = (show) => {
    if (myId !== r.exiledPlayerId && myId !== r.moderatorId) return;
    const exiled = r.players?.[r.exiledPlayerId];
    const rev = { ...(r.revealedRoles || {}) };
    if (show && exiled) rev[exiled.id] = exiled.role;
    putMafiaRoom(checkWinner({ ...r, phase: "DAY_DONE", revealedRoles: rev, updatedAt: Date.now() }));
  };
  const showCardBtn = document.getElementById("m-show-card");
  if (showCardBtn) showCardBtn.onclick = () => respondExile(true);
  const hideCardBtn = document.getElementById("m-hide-card");
  if (hideCardBtn) hideCardBtn.onclick = () => respondExile(false);

  const pickWinner = (w) =>
    putMafiaRoom({
      ...r,
      phase: "FINISHED",
      winner: w,
      winnerReason:
        w === "maniac"
          ? "Мафия и Маньяк остались 1 на 1 - по решению ведущего побеждает Маньяк!"
          : "Мафия и Маньяк остались 1 на 1 - по решению ведущего побеждает Мафия!",
      updatedAt: Date.now(),
    });
  const pickMaf = document.getElementById("m-pick-mafia");
  if (pickMaf) pickMaf.onclick = () => pickWinner("mafia");
  const pickMan = document.getElementById("m-pick-maniac");
  if (pickMan) pickMan.onclick = () => pickWinner("maniac");

  const backLob = document.getElementById("m-back-lobby");
  if (backLob) {
    backLob.onclick = () => {
      mafiaState.notebookMarks = {};
      mafiaState.awardedNights = {};
      const up = {};
      Object.entries(r.players || {}).forEach(([id, p]) => {
        up[id] = { ...p, role: "", alive: true, elimNote: "" };
      });
      if (r.isPublic) {
        registerPublicRoom({ mode: "mafia", code: r.code, name: r.roomName || `Мафия ${r.code}`, players: Object.keys(up).length });
      }
      putMafiaRoom({
        ...r,
        phase: "LOBBY",
        moderatorId: "",
        players: up,
        nightNumber: 0,
        dayNumber: 0,
        activeNightRole: "",
        pendingTargets: {},
        confirmedTargets: {},
        lastActionFeedback: {},
        lastActionColor: {},
        turnQueue: [],
        turnIndex: 0,
        nightCommissarActor: "",
        nightCommissarTarget: "",
        nightCommissarIsMafia: false,
        nightMafiaActors: [],
        nightMafiaTarget: "",
        nightDoctorActor: "",
        nightDoctorTarget: "",
        nightButterflyActor: "",
        nightButterflyTarget: "",
        nightManiacActor: "",
        nightManiacTarget: "",
        lastDoctorTarget: "",
        lastButterflyTarget: "",
        alibiPlayerId: "",
        commissarChecks: {},
        history: [],
        nominees: [],
        dayVotes: {},
        tieCandidates: [],
        isRevote: false,
        skipCooldownIds: [],
        skipGrantedIds: [],
        exiledPlayerId: "",
        dayBanner: "",
        revealedRoles: {},
        endReactions: {},
        autoTimerEndMs: 0,
        autoTimerTotalSec: 0,
        autoTimerPaused: false,
        autoTimerRemainingMs: 0,
        autoFakeEndMs: 0,
        winner: "",
        winnerReason: "",
        updatedAt: Date.now(),
      });
    };
  }
  syncAutoModLoop();
}

export async function mafiaAdminBotStep(botIds) {
  const r = mafiaState.room;
  if (!r) return null;
  const botSet = new Set(botIds || []);
  const alivePlayers = Object.values(r.players || {}).filter((p) => p.alive && p.id !== r.moderatorId);

  if (r.phase === "NIGHT" && r.activeNightRole) {
    const role = r.activeNightRole;
    const actors = alivePlayers.filter((p) => p.role === role && botSet.has(p.id) && !r.confirmedTargets?.[p.id]);
    if (!actors.length) return null;
    const actor = actors[0];
    let pool = alivePlayers.filter((p) => p.id !== actor.id);
    if (role === "mafia") {
      const nonMafia = alivePlayers.filter((p) => p.role !== "mafia");
      if (nonMafia.length) pool = nonMafia;
    } else if (role === "doctor") {
      pool = alivePlayers;
    }
    if (!pool.length) return null;
    const target = pool[Math.floor(Math.random() * pool.length)];
    const prevMyId = mafiaState.myId;
    mafiaState.myId = actor.id;
    try {
      await mafiaConfirmNightChoice(target.id);
    } finally {
      mafiaState.myId = prevMyId;
    }
    return `🤖 ${actor.name} (${role}) выбрал цель: ${target.name}`;
  }

  if (r.phase === "NOMINATION") {
    const curId = (r.turnQueue || [])[r.turnIndex];
    if (!curId || !botSet.has(curId)) return null;
    const actor = r.players?.[curId];
    const pool = alivePlayers.filter((p) => p.id !== curId && !(r.nominees || []).includes(p.id));
    const pick = pool.length && Math.random() < 0.7 ? pool[Math.floor(Math.random() * pool.length)] : null;
    const curNom = [...(r.nominees || [])];
    if (pick && !curNom.includes(pick.id)) curNom.push(pick.id);
    const nextIdx = (r.turnIndex || 0) + 1;
    if (nextIdx < (r.turnQueue || []).length) {
      await putMafiaRoom({ ...r, nominees: curNom, turnIndex: nextIdx, updatedAt: Date.now() });
    } else if (!curNom.length) {
      await putMafiaRoom({ ...r, phase: "DAY_DONE", nominees: [], dayBanner: "Никто не был выставлен на голосование - город засыпает.", updatedAt: Date.now() });
    } else {
      await putMafiaRoom({ ...r, phase: "VOTING", nominees: curNom, turnIndex: 0, dayVotes: {}, isRevote: false, skipGrantedIds: [], updatedAt: Date.now() });
    }
    return pick ? `🤖 ${actor?.name} выставил: ${pick.name}` : `🤖 ${actor?.name} пропустил выставление`;
  }

  if (r.phase === "VOTING") {
    const curId = (r.turnQueue || [])[r.turnIndex];
    if (!curId || !botSet.has(curId)) return null;
    const actor = r.players?.[curId];
    const nominees = r.nominees || [];
    const pool = nominees.filter((nid) => nid !== curId);
    const choice = (pool.length ? pool : nominees)[Math.floor(Math.random() * (pool.length ? pool.length : nominees.length))] || "SKIP";
    const newVotes = { ...(r.dayVotes || {}), [curId]: choice };
    const nextIdx = (r.turnIndex || 0) + 1;
    if (nextIdx < (r.turnQueue || []).length) {
      await putMafiaRoom({ ...r, dayVotes: newVotes, turnIndex: nextIdx, updatedAt: Date.now() });
    } else {
      await putMafiaRoom(resolveDayVotes({ ...r, dayVotes: newVotes }));
    }
    return `🤖 ${actor?.name} проголосовал за: ${choice === "SKIP" ? "Пропуск" : (r.players?.[choice]?.name || choice)}`;
  }

  return null;
}
