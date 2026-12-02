// naic_dead_tome.js — 死灵知识手册（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 死灵知识手册「借阅」 —— 初版（naic 命名空间）
// 常态：细胞再生（2 秒 1 颗心，吃饱和/饱食度）
// 濒死：假死（锁 1 点生命 10 秒，免常规伤害，怕岩浆/爆炸/虚空）
// 代价：亏欠伤害按 饱和 → 饱食度 → 最大生命 抵扣，最大生命保底 1，
//       扣掉的最大生命挂持久修饰符，只有重生成功才还。
(function () {
  const $Func = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  const $Op = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  const $Attr = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  const $Id = Java.loadClass('net.minecraft.resources.Identifier')
  const $Stack = Java.loadClass('net.minecraft.world.item.ItemStack')
  const $Comp = Java.loadClass('net.minecraft.network.chat.Component')
  const $Lore = Java.loadClass('net.minecraft.world.item.component.ItemLore')
  const $List = Java.loadClass('java.util.ArrayList')
  const $Dc = Java.loadClass('net.minecraft.core.component.DataComponents')
  const $Rarity = Java.loadClass('net.minecraft.world.item.Rarity')
  const $DTags = Java.loadClass('net.minecraft.tags.DamageTypeTags')
  const $Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  const $RK = Java.loadClass('net.minecraft.resources.ResourceKey')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $CuriosApi = Java.loadClass('top.theillusivec4.curios.api.CuriosApi')
  const $PotionEffect = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  const $TagKey = Java.loadClass('net.minecraft.tags.TagKey')

  const ID = 'naic:dead_tome'
  // 自动免死类饰品：谁要免死就让自己的物品进这个标签，手册挨到致死一击时无条件让路。
  const DEATH_GUARD = $TagKey.create($Registries.ITEM, $Identifier.parse('naic:death_guard_curios'))
  const COOLDOWN = 90 * 20
  const FEIGN_TICKS = 10 * 20
  const REGEN_INTERVAL = 40
  const REGEN_HEAL = 2
  const REGEN_COST = 1
  const REGEN_MIN_FOOD = 3
  const STARVE_INTERVAL = 40
  const STARVE_DAMAGE = 2
  const SCAR_ID = $Id.parse('naic:dead_tome_scar')
  const HOLD_ID = $Id.parse('naic:dead_tome_hold')

  const W = {}
  const STATES = new Map()

  const DEBUG = true
  function dbg(msg) { if (DEBUG) console.info('[naic_tome] ' + msg) }

  function st(p) {
    const key = p.uuid.toString()
    let s = STATES.get(key)
    if (!s) {
      s = { feign: 0, cd: 0, scar: 0, regen: 0, starve: 0, died: false }
      STATES.set(key, s)
    }
    return s
  }

  const LAVA = $RK.create($Registries.DAMAGE_TYPE, $Identifier.parse('minecraft:lava'))
  const OUT_OF_WORLD = $RK.create($Registries.DAMAGE_TYPE, $Identifier.parse('minecraft:out_of_world'))

  // 只有这三类能穿透假死：爆炸（标签）、岩浆、虚空
  function fatalSource(src) {
    try {
      if (src.is($DTags.IS_EXPLOSION)) return true
      return src.is(LAVA) || src.is(OUT_OF_WORLD)
    } catch (e) {
      console.warn('[naic_tome] fatalSource 判定失败：' + e)
      return false
    }
  }

  function scarApply(p, amount) {
    try {
      p.getAttribute($Attr.MAX_HEALTH).addOrUpdateTransientModifier(
        new $Func(SCAR_ID, -amount, $Op.ADD_VALUE))
    } catch (e) {
      console.warn('[naic_tome] 伤痕修饰符失败：' + e)
    }
  }

  StartupEvents.registry('item', event => {
    const lore = new $List()
    lore.add($Comp.literal('你把它背在身上，会感觉那些东西也爬到你的身上。').withColor(0xb9b3ce))
    lore.add($Comp.literal('常态：每 2 秒回复 1 颗心，吃饱和与饱食度。').withColor(0xb9b3ce))
    lore.add($Comp.literal('濒死：锁 1 点生命 10 秒，免常规伤害；怕岩浆、爆炸、虚空。').withColor(0xb9b3ce))
    lore.add($Comp.literal('欠账按饱和、饱食、最大生命抵扣，只有重生才归还。').withColor(0xb9b3ce))

    event.create(ID, 'kubecurios:curio')
      .slot('back')
      .displayName('死灵知识手册 · 借阅')
      .texture('minecraft:item/book')
      .component($Dc.RARITY, $Rarity.RARE)
      .component($Dc.LORE, new $Lore(lore))
      .script(ID)
  })

  CurioScripts.define(ID, {
    modifyIncomingDamage(ctx) {
      W.p = ctx.entity()
      W.s = st(W.p)
      dbg('受击 dmg=' + ctx.damage() + ' hp=' + W.p.getHealth() + ' feign=' + W.s.feign + ' cd=' + W.s.cd)
      try {
        console.info('[probe] 死灵手册 检查 dmg=' + ctx.damage() + ' hp=' + W.p.getHealth() +
          ' 上限=' + W.p.getMaxHealth() + ' 伤痕=' + W.s.scar + ' feign=' + W.s.feign + ' cd=' + W.s.cd)
      } catch (e) {}
      if (W.s.feign > 0) {
        if (fatalSource(ctx.damageSource())) {
          dbg('假死中遇到岩浆/爆炸/虚空，放行致死')
          W.s.died = true
          return undefined
        }
        dbg('假死中，常规伤害归零')
        return CurioEffects.multiplyDamage(0)
      }
      W.src = ctx.damageSource()
      W.dmg = ctx.damage()
      dbg('非致死？dmg=' + W.dmg + ' hp=' + W.p.getHealth())
      if (W.dmg < W.p.getHealth()) return

      // 免死让路，两类分开判：
      //   1) 自动免死类：身上有 #naic:death_guard_curios 里的饰品，无条件让路（由标签维护，不写死 id）
      //   2) 自家挡灾（naic:yunjuxian）：只在挡灾冷却就绪时让路。
      //      global.naicSaveCd 只在佩戴时更新，摘下后不会自己清，
      //      所以必须先确认护符在身上，否则会读到过时的 cd=0 而一直让路。
      W.t_auto = false
      W.t_hasCharm = false
      try {
        W.t_inv = $CuriosApi.getCuriosInventory(W.p)
        if (W.t_inv.isPresent()) {
          W.t_eq = W.t_inv.get().getEquippedCurios()
          for (W.t_i = 0; W.t_i < W.t_eq.getSlots(); W.t_i++) {
            W.t_stack = W.t_eq.getStackInSlot(W.t_i)
            if (W.t_stack === null || W.t_stack.isEmpty()) continue
            if (W.t_stack.is(DEATH_GUARD)) {
              W.t_auto = true
              break
            }
            if (CuriosUtils.itemId(W.t_stack) === 'naic:yunjuxian') W.t_hasCharm = true
          }
        }
      } catch (e) {
        console.warn('[naic_tome] 扫描免死饰品失败：' + e)
      }
      if (W.t_auto) {
        dbg('有自动免死饰品，手册让路')
        return
      }
      if (W.t_hasCharm) {
        try {
          W.t_key = W.p.uuid.toString()
          W.t_saveCd = global.naicSaveCd ? global.naicSaveCd[W.t_key] : undefined
          if (W.t_saveCd !== undefined && W.t_saveCd <= 0) {
            dbg('挡灾可用，手册让路')
            return
          }
        } catch (e) {}
      }

      if (fatalSource(W.src)) {
        W.s.died = true
        return
      }

      // 假死冷却没转好：这次不能再借命，交给真实伤害结算（真死或被其他机制接住）。
      // 没有这道门禁时，假死结束瞬间若立刻再次吃到致死伤害，会无视 COOLDOWN 反复借命。
      if (W.s.cd > 0) {
        dbg('冷却未转好（剩=' + W.s.cd + '），手册让路给真实伤害')
        return
      }

      W.food = W.p.getFoodData()
      W.sat = W.food.getSaturationLevel()
      W.lvl = W.food.getFoodLevel()
      W.max = W.p.getMaxHealth()
      W.avail = W.sat + W.lvl + Math.max(0, W.max - 1)
      dbg('结算 亏欠=' + W.dmg + ' 饱和=' + W.sat + ' 饱食=' + W.lvl + ' 最大生命=' + W.max + ' 可抵扣=' + W.avail)
      if (W.avail < W.dmg) {
        console.info('[naic_tome] 亏欠 ' + W.dmg + ' 超过可抵扣 ' + W.avail + '，直接死')
        W.s.died = true
        return
      }

      W.debt = W.dmg
      W.take = Math.min(W.sat, W.debt)
      W.debt = W.debt - W.take
      W.food.setSaturation(W.sat - W.take)
      W.take2 = Math.min(W.lvl, W.debt)
      W.debt = W.debt - W.take2
      W.food.setFoodLevel(W.lvl - W.take2)
      if (W.debt > 0) {
        W.s.scar = W.s.scar + W.debt
        scarApply(W.p, W.s.scar)
      }

      W.s.feign = FEIGN_TICKS
      W.s.cd = COOLDOWN
      try {
        W.p.persistentData.putLong('naicFeignUntil', W.p.level.getGameTime() + FEIGN_TICKS)
        console.info('[probe] 手册写窗口 until=' + W.p.persistentData.getLong('naicFeignUntil') + ' now=' + W.p.level.getGameTime())
      } catch (e) {
        console.warn('[probe] 手册写窗口失败：' + e)
      }
      W.p.setHealth(1)
      // 假死期间定住：移速 -100%（瞬时修饰符，重生时清零）
      try {
        W.p.getAttribute($Attr.MOVEMENT_SPEED).addOrUpdateTransientModifier(
          new $Func(HOLD_ID, -1.0, $Op.ADD_MULTIPLIED_TOTAL))
      } catch (e) {
        console.warn('[naic_tome] 定身修饰符失败：' + e)
      }
      try {
        W.p.addEffect(new $PotionEffect($MobEffects.SLOWNESS, FEIGN_TICKS + 20, 6))
        W.p.addEffect(new $PotionEffect($MobEffects.BLINDNESS, FEIGN_TICKS + 20, 0))
        W.p.addEffect(new $PotionEffect($MobEffects.WEAKNESS, FEIGN_TICKS + 20, 0))
      } catch (e) {
        console.warn('[naic_tome] 假死效果施加失败：' + e)
      }
      try {
        W.p.sendOverlayMessage($Comp.literal('你倒下了，身体正在再生（10 秒）').withColor(0xAA0000))
      } catch (e) {}
      dbg('进入假死 亏欠=' + W.dmg + ' 伤痕=' + W.s.scar)
      return CurioEffects.multiplyDamage(0)
    },

    onTick(ctx) {
      W.p = ctx.entity()
      W.s = st(W.p)
      // 真死过（s.died）且已经活着，就清假死与冷却
      if (W.s.died && W.p.isAlive()) {
        W.s.died = false
        W.s.feign = 0
        W.s.cd = 0
        // 伤痕已由重生脚本清掉，内存里的累计也要归零，否则下次会重复叠
        W.s.scar = 0
        dbg('复活后清零：假死、冷却、伤痕计数')
      }

      if (W.s.cd > 0) W.s.cd = W.s.cd - 20

      if (W.s.feign > 0) {
        W.s.feign = W.s.feign - 20
        dbg('假死倒计时 剩=' + W.s.feign + ' 饱食=' + W.p.getFoodData().getFoodLevel())
        try {
          if (W.s.feign > 0) {
            W.p.sendOverlayMessage($Comp.literal('再生中 ' + Math.ceil(W.s.feign / 20) + ' 秒').withColor(0xAAAAAA))
          }
        } catch (e) {}
        if (W.s.feign <= 0) {
          // 假死结束：回“抵扣后剩余最大生命的一半”，回血但不还伤痕。
          try {
            W.p.setHealth(Math.max(1, W.p.getMaxHealth() * 0.5))
            dbg('假死结束回到一半生命：' + W.p.getHealth() + '/' + W.p.getMaxHealth())
          } catch (e) {}
          // 饱食度垫到 6，否则刚爬起来就被饿死。
          try {
            if (W.p.getFoodData().getFoodLevel() < 6) {
              W.p.getFoodData().setFoodLevel(6)
              dbg('假死结束时饱食度过低，垫到 6')
            }
          } catch (e) {}
          try {
            W.p.getAttribute($Attr.MOVEMENT_SPEED).addOrUpdateTransientModifier(
              new $Func(HOLD_ID, 0, $Op.ADD_MULTIPLIED_TOTAL))
            W.p.removeEffect($MobEffects.SLOWNESS)
            W.p.removeEffect($MobEffects.BLINDNESS)
            W.p.removeEffect($MobEffects.WEAKNESS)
            W.p.sendOverlayMessage($Comp.literal('你能动了，但账还欠着').withColor(0xAA0000))
          } catch (e) {
            console.warn('[naic_tome] 解除假死状态失败：' + e)
          }
          dbg('假死结束（未重生），伤痕=' + W.s.scar)
        }
        return
      }

      W.food = W.p.getFoodData()
      W.lvl = W.food.getFoodLevel()

      if (W.lvl <= 0) {
        W.s.starve = W.s.starve + 20
        if (W.s.starve >= STARVE_INTERVAL) {
          W.s.starve = 0
          dbg('分解 -' + STARVE_DAMAGE + '（饱食 0）')
          try { W.p.hurtServer(W.p.level, W.p.damageSources().starve(), STARVE_DAMAGE) } catch (e) {}
        }
        return
      }
      W.s.starve = 0

      if (W.lvl < REGEN_MIN_FOOD) return
      W.s.regen = W.s.regen + 20
      if (W.s.regen >= REGEN_INTERVAL) {
        W.s.regen = 0
        if (W.p.getHealth() < W.p.getMaxHealth()) {
          dbg('再生 +' + REGEN_HEAL + ' 饱食=' + W.lvl)
          W.p.heal(REGEN_HEAL)
          // 代价：先扣饱和，饱和不够就扣饱食度。
          W.sat = W.food.getSaturationLevel()
          if (W.sat >= REGEN_COST) {
            W.food.setSaturation(W.sat - REGEN_COST)
          } else {
            W.food.setSaturation(0)
            W.food.setFoodLevel(Math.max(0, W.food.getFoodLevel() - (REGEN_COST - W.sat)))
          }
        }
      }
    }
  })
})()

})()
