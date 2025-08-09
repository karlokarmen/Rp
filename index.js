// V! Minecraft – Discord Bot + KORUMA
// Gerekli modüller: discord.js, rcon-client, dotenv

const { Client, GatewayIntentBits, EmbedBuilder } = require("discord.js");
const { Rcon } = require("rcon-client");
require("dotenv").config();

const bot = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

// RCON bağlantısı
const rcon = new Rcon({
    host: process.env.MC_HOST,
    port: process.env.MC_RCON_PORT,
    password: process.env.MC_RCON_PASS
});

// Yetkililer
const yetkiliID = ["123456789012345678"]; // Buraya kendi Discord ID'ni yaz
const izinliSunucular = ["111111111111111111"]; // Botun çalışacağı sunucu ID
const GUVENLIK_KEY = "SuperSecretKey123"; // Komut kullanırken gerekli anahtar

bot.once("ready", () => {
    console.log(`✅ Bot giriş yaptı: ${bot.user.tag}`);
    rcon.connect().then(() => console.log("✅ RCON bağlantısı başarılı"));
});

// Komut sistemi
bot.on("messageCreate", async (msg) => {
    if (msg.author.bot) return;
    if (!msg.content.startsWith("V!")) return;
    if (!izinliSunucular.includes(msg.guild.id)) return msg.reply("❌ Bu bot bu sunucuda çalışmaz!");

    const args = msg.content.slice(2).trim().split(/ +/);
    const cmd = args.shift().toLowerCase();

    if (cmd === "mc") {
        if (!yetkiliID.includes(msg.author.id)) {
            return msg.reply("❌ Bu komutu kullanmaya yetkin yok!");
        }

        const key = args.shift();
        if (key !== GUVENLIK_KEY) {
            return msg.reply("🔒 Güvenlik anahtarı yanlış!");
        }

        const komut = args.join(" ");
        if (!komut) return msg.reply("⚠️ Göndermek için bir komut yaz!");

        try {
            const yanit = await rcon.send(komut);
            const embed = new EmbedBuilder()
                .setTitle("📤 Minecraft Konsol Komutu")
                .setColor("Green")
                .addFields(
                    { name: "Komut", value: komut },
                    { name: "Sunucu Yanıtı", value: yanit || "⚠️ Yanıt gelmedi" }
                )
                .setTimestamp();

            msg.channel.send({ embeds: [embed] });
        } catch (err) {
            console.error(err);
            msg.reply("❌ Komut gönderilirken hata oluştu!");
        }
    }
});

// Log dinleme + Şüpheli olay tespiti
rcon.on("output", (data) => {
    const kanal = bot.channels.cache.get(process.env.LOG_CHANNEL_ID);
    if (!kanal) return;

    let renk = "Yellow";
    let baslik = "📜 Minecraft Sunucu Logu";

    if (data.includes("made OP")) {
        renk = "Red";
        baslik = "🚨 OP Yetkisi Verildi!";
    } else if (data.includes("joined the game")) {
        renk = "Blue";
        baslik = "👤 Oyuncu Giriş Yaptı";
    } else if (data.toLowerCase().includes("rcon")) {
        renk = "DarkRed";
        baslik = "⚠️ RCON Etkileşimi!";
    }

    const embed = new EmbedBuilder()
        .setTitle(baslik)
        .setColor(renk)
        .setDescription(`\`\`\`${data}\`\`\``)
        .setTimestamp();

    kanal.send({ embeds: [embed] });
});

bot.login(process.env.DISCORD_TOKEN);
