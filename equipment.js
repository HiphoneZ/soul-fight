// Shared by the checkpoint validator, inventory, combat HUD and field guide.
export const equipment = {
  arc: { name:'电弧链枪', element:'electric', tint:'#6ebaff', maxAmmo:15, interval:0.34, range:236, spread:15 },
  flamer: { name:'喷火枪', element:'fire', tint:'#ff9948', maxAmmo:30, fuelPerSecond:5, range:110, spread:17,
    tapTime:0.2, hitInterval:0.16, chargeInterval:0.32 },
  cryo: { name:'液氮冻枪', element:'ice', tint:'#a6f8ff', maxAmmo:12, interval:0.42, range:161, spread:19 },
  acid: { name:'腐蚀酸液枪', element:'acid', tint:'#bafb59', maxAmmo:10, interval:0.50, range:210, spread:18 },
  air: { name:'气动推枪', element:'air', tint:'#ffb348', maxAmmo:10, interval:0.45, range:156, spread:47 },
  welder: {name:'切割焊枪', element:'laser', tint:'#ffd45e', maxAmmo:12, interval:0.4, warmup:0.12, range:512, spread:4}
}
