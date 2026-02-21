const mineflayer = require('mineflayer')
const Vec3 = require('vec3')
const { exec } = require('child_process')

// ================= CONFIG =================
const bot = mineflayer.createBot({
  host: 'seireiteiiii.aternos.me',
  port: 61277,
  username: 'AFKClimber',
  version: '1.21.1',
  auth: 'offline'
})

// ================= BED RESPAWN =================
const bedPos = new Vec3(-287.058, 180, -537.700)
let spawnSet = false

async function setSpawnPoint() {
  if (spawnSet) return
  const block = bot.blockAt(bedPos)
  if (!block || (block.name !== 'bed' && block.name !== 'red_bed')) return
  try {
    await bot.activateBlock(block)
    spawnSet = true
    console.log('✅ Spawn point set at bed!')
    notifyWindows('Minecraft Bot', 'Spawn point set at bed!')
  } catch (err) {
    console.log('❌ Failed to set spawn:', err.message)
    notifyWindows('Minecraft Bot', `Failed to set spawn: ${err.message}`)
  }
}

// ================= AUTO EAT =================
async function eatFood() {
  if (bot.isEating) return
  const foodItem = bot.inventory.items().find(item => bot.registry.foods[item.name])
  if (!foodItem) return
  try {
    await bot.equip(foodItem, 'hand')
    await bot.consume()
    console.log(`🍖 Ate ${foodItem.name}`)
    notifyWindows('Minecraft Bot', `Ate ${foodItem.name}`)
  } catch (err) {
    console.log('❌ Eat error:', err.message)
    notifyWindows('Minecraft Bot', `Eat error: ${err.message}`)
  }
}

// Auto-eat every 3 seconds if hunger is low
setInterval(async () => {
  if (bot.food <= 16) { // low hunger threshold
    await eatFood()
  }
}, 3000)

// ================= ANTI-AFK =================
setInterval(() => {
  // Random look
  const yaw = Math.random() * Math.PI * 2
  const pitch = (Math.random() - 0.5) * 0.4
  bot.look(yaw, pitch, true)

  // Random jump every 30 seconds
  bot.setControlState('jump', true)
  setTimeout(() => bot.setControlState('jump', false), 300)
}, 30000)

// ================= CHAT COMMANDS =================
bot.on('chat', async (username, message) => {
  if (username === bot.username) return
  const msg = message.toLowerCase()

  // Force eat
  if (msg === 'e') {
    await eatFood()
    bot.chat('🍗 Eating!')
  }

  // Show hunger
  if (msg === 'h') {
    bot.chat(`🍖 Hunger: ${bot.food}/20`)
    notifyWindows('Minecraft Bot', `Hunger: ${bot.food}/20`)
  }

  // Show coordinates
  if (msg === 'c') {
    const pos = bot.entity.position
    bot.chat(`📍 X: ${pos.x.toFixed(2)} Y: ${pos.y.toFixed(2)} Z: ${pos.z.toFixed(2)}`)
    notifyWindows('Minecraft Bot', `Coords: X:${pos.x.toFixed(2)} Y:${pos.y.toFixed(2)} Z:${pos.z.toFixed(2)}`)
  }
})

// ================= BOT EVENTS =================
bot.on('spawn', async () => {
  console.log('✅ Bot spawned!')
  notifyWindows('Minecraft Bot', 'Bot spawned!')
  // set respawn point at bed if near
  await setSpawnPoint()
})

bot.on('login', () => {
  console.log('✅ Bot logged in!')
  notifyWindows('Minecraft Bot', 'Bot logged in!')
})

bot.on('end', () => {
  console.log('⚠️ Bot disconnected!')
  notifyWindows('Minecraft Bot', 'Bot disconnected!')
})

bot.on('kicked', reason => {
  console.log('🚫 Kicked:', reason)
  notifyWindows('Minecraft Bot', `Kicked: ${reason}`)
})

bot.on('error', err => {
  console.log('❌ Error:', err.message)
  notifyWindows('Minecraft Bot', `Error: ${err.message}`)
})

// ================= PREVENT TIMEOUT =================
setInterval(() => {
  // slight move left-right to prevent server timeout
  bot.setControlState('left', true)
  setTimeout(() => bot.setControlState('left', false), 500)
}, 15000)

// ================= WINDOWS NOTIFICATION =================
function notifyWindows(title, message) {
  const command = `powershell -NoProfile -Command "Try {Import-Module BurntToast; New-BurntToastNotification -Text '${title}', '${message}'} Catch {Write-Output 'Notification failed'}"`
  exec(command, (err) => { if (err) console.log('❌ Notification error:', err.message) })
}

// ================= AUTO RESPAWN =================
bot.on('death', () => {
  console.log('💀 Bot died — respawning...')
  notifyWindows('Minecraft Bot', 'Bot died — respawning...')
})