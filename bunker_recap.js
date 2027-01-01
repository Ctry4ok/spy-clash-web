// Автоматический движок расчёта баллов, % выживания и хронологии Бункера 2.0
// Детерминированный алгоритм (1:1 с Android BunkerRecapEngine.kt) - все игроки видят одинаковый финал!

export const RECAP_METRIC_META = [
  { key: "phys",     label: "Физическая пригодность" },
  { key: "prof",     label: "Профессиональная полезность" },
  { key: "psych",    label: "Психологическая устойчивость" },
  { key: "res",      label: "Ресурсы и снаряжение" },
  { key: "threat",   label: "Противодействие угрозам" },
  { key: "social",   label: "Групповая динамика" },
  { key: "longterm", label: "Долгосрочное выживание" },
];

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function collectPlayerTags(player) {
  const set = new Set();
  (player?.cards || []).forEach((c) => {
    (c.tags || []).forEach((t) => set.add(t));
    if (c.slot === "race") {
      if (c.gender === "male") set.add("male");
      if (c.gender === "female") set.add("female");
      if (c.gender === "both") { set.add("male"); set.add("female"); set.add("fertile"); }
      if (Number(c.age || 30) >= 65) set.add("elderly");
      if (Number(c.age || 30) <= 32) set.add("young");
    }
    if (c.slot === "health" && c.fertile === false) set.add("sterile");
  });
  return set;
}

function cardTitle(player, slot) {
  return (player?.cards || []).find((c) => c.slot === slot)?.title || "";
}

function evaluateGroup(groupPlayers, { isInside, catastrophe, findings, threats, reproductionMode, reproPassed, seed }) {
  const metrics = { phys: 0, prof: 0, psych: 0, res: 0, threat: 0, social: 0, longterm: 0 };
  const allTags = new Set();

  groupPlayers.forEach((p) => {
    const pTags = collectPlayerTags(p);
    pTags.forEach((t) => allTags.add(t));
    (p.cards || []).forEach((c) => {
      const st = c.stats || {};
      Object.keys(metrics).forEach((k) => {
        metrics[k] += Number(st[k] || 0);
      });
    });
    const bio = (p.cards || []).find((c) => c.slot === "race");
    if (bio && Number(bio.age || 30) >= 68) {
      metrics.phys -= 4;
      metrics.longterm -= 3;
    }
  });

  // Внутри бункера учитываем открытые Находки и Угрозы!
  const counteredThreats = [];
  const uncounteredThreats = [];
  if (isInside) {
    findings.forEach((f) => {
      const st = f.stats || {};
      Object.keys(metrics).forEach((k) => { metrics[k] += Number(st[k] || 0); });
      (f.tags || []).forEach((t) => allTags.add(t));
    });
    threats.forEach((th) => {
      const needed = th.counterTags || ["tech", "medical", "psych"];
      const hits = needed.filter((t) => allTags.has(t));
      if (hits.length > 0) {
        counteredThreats.push(th);
        metrics.threat += 6;
      } else {
        uncounteredThreats.push(th);
        const st = th.stats || {};
        Object.keys(metrics).forEach((k) => { metrics[k] += Number(st[k] || 0); });
        metrics.threat -= 5;
      }
    });
  } else {
    // Снаружи нет бункера - тяжёлый климат катастрофы бьёт напрямую
    metrics.res -= 10;
    metrics.threat -= 12;
    metrics.longterm -= 10;
    metrics.phys -= 6;
  }

  // Синергия с катастрофой
  const catTags = catastrophe?.tags || [];
  const catHits = catTags.filter((t) => allTags.has(t));
  if (catHits.length >= 2) {
    metrics.prof += 8;
    metrics.threat += 8;
    metrics.longterm += 6;
  } else if (catHits.length === 1) {
    metrics.prof += 4;
    metrics.threat += 3;
  } else {
    metrics.threat -= 8;
    metrics.longterm -= 5;
  }

  // Проверка продолжения рода
  if (reproductionMode && isInside) {
    if (reproPassed) {
      metrics.longterm += 12;
    } else {
      metrics.longterm -= 22;
      metrics.social -= 6;
    }
  }

  // Балансируем масштаб критериев до красивых чисел (-25 .. +25)
  const scaled = {};
  let totalPts = 0;
  Object.keys(metrics).forEach((k) => {
    const norm = Math.round(metrics[k] / Math.max(1, Math.sqrt(Math.max(1, groupPlayers.length))));
    const clamped = clamp(norm, -25, 25);
    scaled[k] = clamped;
    totalPts += clamped;
  });

  let percent = isInside
    ? clamp(Math.round(48 + totalPts * 0.65), 6, 97)
    : clamp(Math.round(24 + totalPts * 0.55), 4, 84);
  if (isInside && reproductionMode && !reproPassed) {
    percent = Math.min(percent, 34);
  }
  if (groupPlayers.length === 0) percent = 0;

  const survived = isInside
    ? percent >= 50 && (!reproductionMode || reproPassed)
    : percent >= 48 && groupPlayers.length > 0;

  // Хронология по 4 временным промежуткам
  const monthsTotal = Math.max(12, Number(catastrophe?.months || 24));
  const stepLabels =
    monthsTotal <= 12
      ? ["3 мес.", "6 мес.", "9 мес.", "1 год"]
      : monthsTotal <= 24
        ? ["3 мес.", "6 мес.", "1 год", `${Math.round(monthsTotal / 12 * 10) / 10} г.`]
        : ["3 мес.", "6 мес.", "1 год", `${Math.round(monthsTotal / 12)} г.`];

  const p1 = groupPlayers[0];
  const p2 = groupPlayers[1] || groupPlayers[0];
  const p3 = groupPlayers[2] || p2;
  const prof1 = cardTitle(p1, "profession") || "выживший";
  const prof2 = cardTitle(p2, "profession") || "напарник";
  const bag1 = cardTitle(p1, "luggage") || "подручные вещи";
  const bag2 = cardTitle(p2, "luggage") || "запасной рюкзак";
  const hl1 = cardTitle(p1, "health") || "";
  const hob2 = cardTitle(p2, "hobby") || "";
  const fact1 = cardTitle(p3, "fact") || "";
  const phob2 = cardTitle(p2, "phobia") || "";
  const find1 = findings[0]?.title || "системы жизнеобеспечения";
  const find2 = findings[1]?.title || find1;
  const thr1 = uncounteredThreats[0]?.title || threats[0]?.title || "сбой вентиляции";
  const thr2 = uncounteredThreats[1]?.title || threats[1]?.title || "дефицит ресурсов";
  const catTitle = catastrophe?.title || "катастрофа";

  const timeline = [];
  if (groupPlayers.length === 0) {
    timeline.push({ period: stepLabels[0], title: "Никого не осталось", status: "dead", text: "В этой группе не оказалось ни одного участника." });
  } else if (isInside) {
    // 3 мес.
    timeline.push({
      period: stepLabels[0],
      title: scaled.res >= 0 ? "Обустройство ковчега" : "Первые сбои",
      status: percent >= 35 ? "alive" : "risk",
      text: `${p1.name} (${prof1}) и ${p2 !== p1 ? `${p2.name} (${prof2})` : "команда"} запускают «${find1}». В ход сразу идут «${bag1}»${bag2 !== bag1 ? ` и «${bag2}»` : ""}. Пока снаружи бушует «${catTitle}», группа держится за счёт дисциплины.`,
    });
    // 6 мес.
    const midStatus = percent >= 55 ? "alive" : percent >= 30 ? "risk" : "dead";
    timeline.push({
      period: stepLabels[1],
      title: uncounteredThreats.length ? `Кризис: ${thr1}` : "Проверка на прочность",
      status: midStatus,
      text:
        midStatus === "dead"
          ? `Угроза «${thr1}» застаёт бункер врасплох. ${hl1 ? `Ситуацию усугубляет «${hl1}» у ${p1.name}. ` : ""}Запасы тают, и в тесных стенах вспыхивает паника, с которой уже некому справиться.`
          : uncounteredThreats.length
            ? `Бункер накрывает «${thr1}». ${phob2 && phob2 !== "Нет фобий" ? `У ${p2.name} обостряется «${phob2}», но ` : ""}${p1.name} использует «${find2}» и «${bag1}», чтобы стабилизировать обстановку.`
            : `Когда возникает «${thr1}», навыки ${prof1.toLowerCase()} и «${hob2 || bag2}» позволяют закрыть угрозу без потерь. ${fact1 ? `Особенно помогает факт: «${fact1}».` : ""}`,
    });
    // 9 мес. / 1 год
    const lateStatus = percent >= 50 ? "alive" : percent >= 35 ? "risk" : "dead";
    timeline.push({
      period: stepLabels[2],
      title: lateStatus === "dead" ? "Отказ систем" : "Испытание изоляцией",
      status: lateStatus,
      text:
        lateStatus === "dead"
          ? `После затяжной изоляции «${thr2}» добивает ослабленную команду. Без нужных специалистов системы жизнеобеспечения окончательно глохнут.`
          : `Затяжная изоляция проверяет нервы на разрыв. ${p2.name} (${prof2}) налаживает быт вокруг «${find2}», а ${p1.name} следит за датчиками поверхности и готовит выход.`,
    });
    // Финал
    timeline.push({
      period: stepLabels[3],
      title: survived ? "Выход в новый мир" : !reproPassed && reproductionMode ? "Тупик возрождения" : "Тишина под землёй",
      status: survived ? "alive" : "dead",
      text: survived
        ? `Гермодверь открывается! Команда (${groupPlayers.map((x) => x.name).join(", ")}) успешно переждала «${catTitle}», справилась с угрозами и готова выполнить главную цель и возродить жизнь на поверхности.`
        : !reproPassed && reproductionMode
          ? `Команда сумела пережить «${catTitle}» внутри бункера, но миссия «Продолжение рода» провалена - без фертильной разнополой пары человечество обречено на угасание.`
          : `Когда срок изоляции истекает, гермодверь так и не открывается. «${catTitle}» и нехватка критических навыков оказались сильнее - бункер превратился в безмолвный памятник.`,
    });
  } else {
    // Снаружи ("у костра")
    timeline.push({
      period: stepLabels[0],
      title: "У костра за стеной",
      status: percent >= 40 ? "alive" : "risk",
      text: `Изгнанные ${groupPlayers.map((x) => `${x.name} (${cardTitle(x, "profession") || "выживший"})`).join(", ")} разбивают временный лагерь в руинах. Единственная надежда - «${bag1}»${bag2 !== bag1 ? ` и «${bag2}»` : ""}.`,
    });
    const outMid = percent >= 50 ? "alive" : percent >= 30 ? "risk" : "dead";
    timeline.push({
      period: stepLabels[1],
      title: outMid === "dead" ? "Удар стихии" : "Борьба за укрытие",
      status: outMid,
      text:
        outMid === "dead"
          ? `«${catTitle}» не щадит тех, кто остался без герметичных стен. ${hl1 ? `«${hl1}» у ${p1.name} резко снижает шансы, и лагерь не выдерживает первой суровой волны.` : "Снаряжения и медикаментов не хватает, чтобы пережить разгар катастрофы."}`
          : `Вопреки всему, ${p1.name} (${prof1}) находит заброшенное подземное укрытие, а ${p2.name} пускает в дело «${hob2 || bag2}». Изгнанники доказывают, что их рано списали со счетов!`,
    });
    const outLate = percent >= 48 ? "alive" : "dead";
    timeline.push({
      period: stepLabels[2],
      title: outLate === "alive" ? "Вольная община" : "Забвение в пустошах",
      status: outLate,
      text:
        outLate === "alive"
          ? `Опираясь на «${fact1 || bag1}», группа снаружи осваивает руины и даже налаживает добычу припасов на поверхности.`
          : `От лагеря у костра остаются лишь ржавые остатки снаряжения и потухший очаг. Природа и «${catTitle}» стирают следы изгнанников.`,
    });
    timeline.push({
      period: stepLabels[3],
      title: survived ? "Невероятное спасение!" : "Прах к праху",
      status: survived ? "alive" : "dead",
      text: survived
        ? `Сенсация! Оставшиеся снаружи (${groupPlayers.map((x) => x.name).join(", ")}) умудрились выжить на пустошах и основать собственное поселение без бункера!`
        : `История изгнанников обрывается под открытым небом - без стен убежища пережить «${catTitle}» оказалось почти невозможно.`,
    });
  }

  return {
    percent,
    survived,
    totalScore: totalPts,
    metrics: scaled,
    playerIds: groupPlayers.map((p) => p.id),
    timeline,
  };
}

export function computeBunkerRecap(room) {
  const playing = Object.values(room.players || {}).filter((p) => !p.isSpectatorMod);
  const insidePlayers = playing.filter((p) => p.alive);
  const outsidePlayers = playing.filter((p) => !p.alive);
  const allBunker = room.bunkerCards || [];
  const findings = allBunker.filter((c) => c.revealed && c.kind !== "bad");
  const threats = allBunker.filter((c) => c.revealed && c.kind === "bad");
  const seed = hashSeed(`${room.code || "BK"}_${room.roundNumber || 5}_${insidePlayers.length}`);

  const inside = evaluateGroup(insidePlayers, {
    isInside: true,
    catastrophe: room.catastrophe,
    findings,
    threats,
    reproductionMode: Boolean(room.reproductionMode),
    reproPassed: room.reproductionCheckPassed !== false,
    seed,
  });
  const outside = evaluateGroup(outsidePlayers, {
    isInside: false,
    catastrophe: room.catastrophe,
    findings,
    threats,
    reproductionMode: false,
    reproPassed: true,
    seed: seed + 17,
  });

  const verdict = inside.survived && outside.survived
    ? `Удивительный финал! Группа в бункере (${inside.percent}%) справилась с катастрофой, а изгнанники снаружи (${outside.percent}%) вопреки всему тоже смогли выжить и создать второе поселение!`
    : inside.survived
      ? `Бункер выстоял (${inside.percent}% против ${outside.percent}% снаружи)! Грамотный отбор спас человечество - выжившие успешно прошли все испытания.`
      : outside.survived
        ? `Ирония судьбы! Бункер не справился (${inside.percent}%), зато изгнанники снаружи (${outside.percent}%) сумели адаптироваться и спасли цивилизацию!`
        : `Мрачный финал: ни бункер (${inside.percent}%), ни изгнанники снаружи (${outside.percent}%) не смогли одолеть «${room.catastrophe?.title || "катастрофу"}».`;

  return { inside, outside, verdict };
}
