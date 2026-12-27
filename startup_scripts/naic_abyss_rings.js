// naic_abyss_rings.js — 深暗虚空 · 枪械专属改件（A 案：有代价的强化）
// 5 件 IV 级 + 怨恨「同罪」III 级；全部占 ring 槽，一次一枚。
(function () {
  const $Comp = Java.loadClass('net.minecraft.network.chat.Component')
  const $DC = Java.loadClass('net.minecraft.core.component.DataComponents')
  const $Rarity = Java.loadClass('net.minecraft.world.item.Rarity')
  const $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  const $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')

  const COL = {
    lore: 0xb9b3ce,
    body: 0xe5e9f2,
    light: 0x9fe6ff,
    gold: 0xffd678,
    bad: 0xff8f8f
  }

  function t(text, color) {
    return $Comp.literal(text).withColor(color)
  }

  StartupEvents.registry('item', event => {
    // 叛教者 · 叛教者-终铸
    event.create('tt:abyss_ring_apostasy', 'kubecurios:curio')
      .slot('ring')
      .displayName('叛教者-终铸')
      .texture('tt:item/abyss_ring_apostasy')
      .component($DC.RARITY, $Rarity.EPIC)
      .hideAttribute()
      .tooltip(t('弹仓里多出的两发，账记在你身上。', COL.lore))
      .holdTooltip('shift', t('叛教者-终铸 · 效果', COL.light),
        t('【强化】弹仓 4→6 发；只打 1 发主弹，不再追加碎片；射击间隔 25→35 tick；空仓换弹只消耗当前生命的 25%；对缠灵目标伤害 +25%。', COL.body),
        t('【渎神】空仓换弹完成后 3 秒内，受到的治疗 −50%。', COL.bad),
        t('仅主手持有 叛教者 且佩戴本戒时生效。', COL.lore))

    // 异端 · 七重圣礼
    event.create('tt:abyss_ring_heresy', 'kubecurios:curio')
      .slot('ring')
      .displayName('七重圣礼')
      .texture('tt:item/abyss_ring_heresy')
      .component($DC.RARITY, $Rarity.EPIC)
      .hideAttribute()
      .tooltip(t('七发齐出，然后不许再躲。', COL.lore))
      .holdTooltip('shift', t('七重圣礼 · 效果', COL.light),
        t('【强化】满仓潜行齐射 7 发不再降低射程与穿透；全弹齐射后的装填 45%→25% 当前生命；黄金血弹不再降低伤害。', COL.body),
        t('【暴露】全弹齐射后 10 秒内不能潜行，移速 −20%。', COL.bad),
        t('仅主手持有 异端 且佩戴本戒时生效。', COL.lore))

    // 厌世 · 不厌
    event.create('tt:abyss_ring_misanthropy', 'kubecurios:curio')
      .slot('ring')
      .displayName('不厌')
      .texture('tt:item/abyss_ring_misanthropy')
      .component($DC.RARITY, $Rarity.EPIC)
      .hideAttribute()
      .tooltip(t('你嫌世界厌，世界也嫌你。', COL.lore))
      .holdTooltip('shift', t('不厌 · 效果', COL.light),
        t('【强化】圣露烧伤可叠层，最多 5 层；每次命中使持续时间刷新为 11 秒（+3 秒）；厌世的散射更集中。', COL.body),
        t('【同源】佩戴期间每 4 秒给自己叠 1 层圣露烧伤。', COL.bad),
        t('仅主手持有 厌世 且佩戴本戒时生效（自身叠层只看是否佩戴）。', COL.lore))

    // 危难 · 危难自持
    event.create('tt:abyss_ring_peril', 'kubecurios:curio')
      .slot('ring')
      .displayName('危难自持')
      .texture('tt:item/abyss_ring_peril')
      .component($DC.RARITY, $Rarity.EPIC)
      .hideAttribute()
      .tooltip(t('枪口对着自己。活下来，就舍不得停手。', COL.lore))
      .holdTooltip('shift', t('危难自持 · 效果', COL.light),
        t('【强化】肾上腺素 1–4 层时，每层使危难枪子弹伤害 +10%；到 5 层总加成改为 +66.6%。', COL.body),
        t('【自持】0–2 层时潜行自射致死会锁到 1 点生命；3 层起不再免死，3–4 层移速 +10%，5 层移速 +20%。', COL.body),
        t('【魔鬼】肾上腺素处于 3、4、5 层时，自射对自身的伤害改为 ×6.66。', COL.bad),
        t('【透支】自射后 3 秒内，受到的治疗 −100%。', COL.bad),
        t('仅主手持有 危难 且佩戴本戒时生效。', COL.lore))

    // 深渊巨口 · 张开的巨口
    event.create('tt:abyss_ring_maw', 'kubecurios:curio')
      .slot('ring')
      .displayName('张开的巨口')
      .texture('tt:item/abyss_ring_maw')
      .component($DC.RARITY, $Rarity.EPIC)
      .hideAttribute()
      .tooltip(t('嘴里塞满虚空，也吞得下自己。', COL.lore))
      .holdTooltip('shift', t('张开的巨口 · 效果', COL.light),
        t('【强化】深渊印记上限 5→10 层，每发弹丸 6→10 颗；印记爆裂时波及受害者 1 格内的其他生物；换弹的生命代价 8→4。', COL.body),
        t('【反沾】满仓（12 发）射击时，自己也叠 1 层深渊印记。', COL.bad),
        t('仅主手持有 深渊巨口 且佩戴本戒时生效。', COL.lore))

    // 怨恨 · 同罪
    event.create('tt:abyss_ring_spite', 'kubecurios:curio')
      .slot('ring')
      .displayName('同罪')
      .texture('tt:item/abyss_ring_spite')
      .component($DC.RARITY, $Rarity.RARE)
      .hideAttribute()
      .tooltip(t('恨意不会消失，只会多带一个人。', COL.lore))
      .holdTooltip('shift', t('同罪 · 效果', COL.light),
        t('【强化】怨恨的散弹 12→18 颗；转移的负面效果会扩散给目标周围 1 个生物。', COL.body),
        t('【积怨】你身上所有负面效果的持续时间 +30%。', COL.bad),
        t('仅主手持有 怨恨 且佩戴本戒时生效。', COL.lore))

        // 枪械零件袋 · hands 集成饰品：枪线六环的集成件
    event.create('tt:gun_parts_bag', 'kubecurios:curio')
      .slot('hands')
      .displayName('枪械零件袋')
      .texture('tt:item/gun_parts_bag')
      .component($DC.RARITY, $Rarity.EPIC)
      .hideAttribute()
      .activeSkillCooldown(20)
      .script('tt:gun_parts_bag')
      .tooltip(t('六件枪械零件收进一只袋子。', COL.lore))
      .holdTooltip('shift', t('枪械零件袋 · 效果', COL.light),
        t('【集成】按当前主手自动启用对应枪的专属改件；终铸只适配叛教者，其他枪同理。', COL.body),
        t('【独立】Ⅴ「叛教者罪刃」不再兼管六环；万花信筒仍在 belt 槽独立生效。', COL.lore),
        t('【切换】按 V 在 A「普适化改造」/ B「实验化改件」之间翻面；同一时间只启用一面。B 面效果见《枪械改件实验录》。', COL.light))

// Ⅴ · 叛教者罪刃（charm；三枚钉）
    var b5 = event.create('tt:apostate_sinblade', 'kubecurios:curio')
      .slot('charm')
      .displayName('叛教者罪刃')
      .parentModel('tt:item/apostate_sinblade_model')
      .component($DC.RARITY, $Rarity.EPIC)
      .hideAttribute()
      .tooltip(t('三枚钉，钉死一个伪神。', COL.lore))
      .holdTooltip('shift', t('叛教者罪刃 · 效果', COL.light),
        t('【继承】通用 charm Ⅰ→Ⅳ 全部继承。', COL.body),
        t('【独立】不再按主手适配枪械改件；六件改件改由「枪械零件袋」在 hands 槽集成。', COL.body),
        t('【主动·三钉自钉】按一次主动键，三枚钉每 1 秒依次钉入自己，不可拔出：', COL.gold),
        t('第一钉：伤害 +25%，受到伤害 −25%，立刻失去当前生命的 66%。', COL.bad),
        t('第二钉：失明至钉刑结束；每 5 秒流失 5% 当前生命；获得 50 格金色灵视与 +25% 弹射物伤害。', COL.bad),
        t('第三钉：移速 −40%；钉后 15 秒内生命无法低于 1；周围其他玩家获得 10% 减伤，持续 15 秒。', COL.bad),
        t('三钉全部钉入 45 秒后，血流尽而亡。', COL.bad))
      .activeSkillCooldown(1)
      .script('tt:apostate_sinblade')
    b5.onEquip(ctx => { try { global.naicAbyssCore.equip(ctx.entity(), 5) } catch (eEq) {} })
    b5.onUnequip(ctx => { try { global.naicAbyssCore.unequip(ctx.entity()) } catch (eUq) {} })
  })

  // Ⅴ 的 CurioScripts：继承Ⅳ级通用 charm 的全部回调，再加主动「三钉自钉」。
  // 状态写进 persistentData，由 server_scripts/naic_abyss_sinblade.js 每 tick 处理失血、失明、灵视、锁血与死亡。
  var coreDef4 = null
  try { coreDef4 = global.naicAbyssCore.definition(5) } catch (eCoreDef) {}
  if (coreDef4 != null) {
    var sinDef = {}
    for (var key in coreDef4) { if (Object.prototype.hasOwnProperty.call(coreDef4, key)) sinDef[key] = coreDef4[key] }
    sinDef.onActivate = function (ctx) {
      try {
        var p = ctx.entity()
        if (p == null) return
        var pd = p.persistentData
        var n = pd.getInt('naicSinNails').orElse(0)
        var nextAt = pd.getLong('naicSinNextAt').orElse(0)
        if (n >= 3) {
          try { p.sendOverlayMessage(t('三枚钉都已钉入。', COL.bad)) } catch (eMsg0) {}
          return
        }
        if (nextAt > 0) return  // 已在钉刑序列中，按一次即可，不再手动逐钉
        var now = 0
        try { now = Number(p.level.getLevelData().getGameTime()) } catch (e0) { now = Math.floor(Date.now() / 50) }
        pd.putLong('naicSinNextAt', now)
        try { p.sendOverlayMessage(t(n > 0 ? '继续钉刑。' : '钉刑开始，三枚钉依次落下。', COL.bad)) } catch (eMsg1) {}
        try { console.info('[naic][sinblade] active start by ' + String(p.uuid) + ' nails=' + n) } catch (eL0) {}
      } catch (eAct) {
        try { console.warn('[naic][sinblade] onActivate failed: ' + eAct) } catch (eL) {}
      }
    }
    CurioScripts.define('tt:apostate_sinblade', sinDef)
  } else {
    try { console.warn('[naic][sinblade] core definition missing; V active script not bound') } catch (eW) {}
  }
  try {
    CurioScripts.define('tt:gun_parts_bag', {
      onActivate: function (ctx) {
        try {
          var p = ctx.entity(); if (p == null) return
          var pd = p.persistentData
          // Rhino 的 Optional.orElse(Integer) 是 Java 包装对象，严格 === 比较会得到 false；先转成 JS 数字。
          var cur = Number(pd.getInt('naicGunBagSide').orElse(0))
          if (isNaN(cur)) cur = 0
          var next = cur === 0 ? 1 : 0
          pd.putInt('naicGunBagSide', next)
          p.sendOverlayMessage(t(next === 1 ? '枪械零件袋：实验化改件（B面）' : '枪械零件袋：普适化改造（A面）', next === 1 ? COL.gold : COL.light))
          try { console.info('[naic][bag] side=' + next) } catch (eBagLog) {}
        } catch (eBagAct) {}
      }
    })
  } catch (eBagDef) {}

})()
