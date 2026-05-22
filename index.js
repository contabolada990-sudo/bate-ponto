const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  REST,
  Routes,
  SlashCommandBuilder,
  RoleSelectMenuBuilder,
  ChannelSelectMenuBuilder,
  UserSelectMenuBuilder,
  ChannelType
} = require('discord.js');

require('dotenv').config();

const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;

/* ================= CONFIG ================= */

const config = {
  adminRole: null,
  channelId: null,
  logsChannelId: null
};

/* ================= DATABASE ================= */

const db = {};
let selectedUser = null;

/* ================= BOT ================= */

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

/* ================= SLASH ================= */

const commands = [

  new SlashCommandBuilder()
    .setName('menubt')
    .setDescription('Enviar menu'),

  new SlashCommandBuilder()
    .setName('configurarbt')
    .setDescription('Configurar sistema'),

  new SlashCommandBuilder()
    .setName('rankanalistasbt')
    .setDescription('Ranking')

].map(c => c.toJSON());

const rest = new REST({ version: '10' }).setToken(TOKEN);

(async () => {

  await rest.put(
    Routes.applicationCommands(CLIENT_ID),
    { body: commands }
  );

  console.log('✔ Slash registrados');

})();

/* ================= HELPERS ================= */

function format(ms) {

  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);

  return `${h}h ${m}m`;
}

function toMs(h = 0, m = 0) {
  return (h * 3600000) + (m * 60000);
}

function getHour() {

  return new Date().toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

/* ================= READY ================= */

client.once('ready', () => {

  console.log(`🤖 Online: ${client.user.tag}`);

});

/* ================= INTERACTIONS ================= */

client.on('interactionCreate', async (i) => {

  /* ================================================= */
  /* ================= SLASH COMMANDS ================= */
  /* ================================================= */

  if (i.isChatInputCommand()) {

    const id = i.user.id;

    if (!db[id]) {

      db[id] = {
        start: null,
        total: 0,
        logMessageId: null
      };
    }

    /* ================= MENU ================= */

    if (i.commandName === 'menubt') {

      if (!config.channelId) {

        return i.reply({
          content: '❌ Configure o canal primeiro',
          ephemeral: true
        });
      }

      const channel = await client.channels.fetch(config.channelId);

      const embed = new EmbedBuilder()
        .setColor('#ff0000')
        .setTitle('🔴 SISTEMA DE PONTO')
        .setDescription(
          'Use os botões abaixo.\n\n' +
          '🟢 Entrar em serviço\n' +
          '🔴 Sair do serviço\n' +
          '📊 Ver suas horas\n' +
          '⚙️ Painel admin'
        )
        .setThumbnail(client.user.displayAvatarURL());

      const row = new ActionRowBuilder()
        .addComponents(

          new ButtonBuilder()
            .setCustomId('entrar')
            .setLabel('ENTRAR')
            .setEmoji('🟢')
            .setStyle(ButtonStyle.Success),

          new ButtonBuilder()
            .setCustomId('sair')
            .setLabel('SAIR')
            .setEmoji('🔴')
            .setStyle(ButtonStyle.Danger),

          new ButtonBuilder()
            .setCustomId('horas')
            .setLabel('HORAS')
            .setEmoji('📊')
            .setStyle(ButtonStyle.Primary),

          new ButtonBuilder()
            .setCustomId('config')
            .setEmoji('⚙️')
            .setStyle(ButtonStyle.Secondary)
        );

      await channel.send({
        embeds: [embed],
        components: [row]
      });

      return i.reply({
        content: '✔ Menu enviado',
        ephemeral: true
      });
    }

    /* ================= CONFIG ================= */

    if (i.commandName === 'configurarbt') {

      const embed = new EmbedBuilder()
        .setColor('#ff0000')
        .setTitle('⚙️ CONFIGURAÇÃO')
        .setDescription(

          `📌 Canal Menu:\n${
            config.channelId
              ? `<#${config.channelId}>`
              : 'Não definido'
          }\n\n` +

          `📝 Canal Logs:\n${
            config.logsChannelId
              ? `<#${config.logsChannelId}>`
              : 'Não definido'
          }\n\n` +

          `👮 Cargo Admin:\n${
            config.adminRole
              ? `<@&${config.adminRole}>`
              : 'Não definido'
          }`
        );

      const channelRow = new ActionRowBuilder()
        .addComponents(

          new ChannelSelectMenuBuilder()
            .setCustomId('set_channel')
            .setPlaceholder('Selecionar canal menu')
            .addChannelTypes(ChannelType.GuildText)
        );

      const logsRow = new ActionRowBuilder()
        .addComponents(

          new ChannelSelectMenuBuilder()
            .setCustomId('set_logs')
            .setPlaceholder('Selecionar canal logs')
            .addChannelTypes(ChannelType.GuildText)
        );

      const roleRow = new ActionRowBuilder()
        .addComponents(

          new RoleSelectMenuBuilder()
            .setCustomId('set_role')
            .setPlaceholder('Selecionar cargo admin')
        );

      return i.reply({
        embeds: [embed],
        components: [channelRow, logsRow, roleRow],
        ephemeral: true
      });
    }

    /* ================= RANK ================= */

    if (i.commandName === 'rankanalistasbt') {

      const ranking = Object.entries(db)
        .sort((a, b) => b[1].total - a[1].total)
        .slice(0, 10)
        .map((u, index) =>
          `${index + 1}. <@${u[0]}> - ${format(u[1].total)}`
        )
        .join('\n') || 'Sem dados';

      const embed = new EmbedBuilder()
        .setColor('#ff0000')
        .setTitle('🏆 RANKING')
        .setDescription(ranking);

      return i.reply({
        embeds: [embed]
      });
    }
  }

  /* ================================================= */
  /* ================= SELECT MENUS ================== */
  /* ================================================= */

  if (i.isChannelSelectMenu()) {

    if (i.customId === 'set_channel') {

      config.channelId = i.values[0];

      return i.reply({
        content: '✔ Canal menu configurado',
        ephemeral: true
      });
    }

    if (i.customId === 'set_logs') {

      config.logsChannelId = i.values[0];

      return i.reply({
        content: '✔ Canal logs configurado',
        ephemeral: true
      });
    }
  }

  if (i.isRoleSelectMenu()) {

    if (i.customId === 'set_role') {

      config.adminRole = i.values[0];

      return i.reply({
        content: '✔ Cargo admin configurado',
        ephemeral: true
      });
    }
  }

  if (i.isUserSelectMenu()) {

    if (i.customId === 'select_user') {

      selectedUser = i.values[0];

      return i.reply({
        content: `✔ Usuário selecionado: <@${selectedUser}>`,
        ephemeral: true
      });
    }
  }

  /* ================================================= */
  /* ==================== BUTTONS ==================== */
  /* ================================================= */

  if (i.isButton()) {

    const id = i.user.id;

    if (!db[id]) {

      db[id] = {
        start: null,
        total: 0,
        logMessageId: null
      };
    }

    /* ================= ENTRAR ================= */

    if (i.customId === 'entrar') {

      if (db[id].start !== null) {

        return i.reply({
          content: '❌ Você já está em serviço',
          ephemeral: true
        });
      }

      db[id].start = Date.now();

      /* ===== LOGS ===== */

      if (config.logsChannelId) {

        const logs = await client.channels.fetch(config.logsChannelId);

        const embed = new EmbedBuilder()
          .setColor('#ff0000')
          .setAuthor({
            name: 'ANALISTAS ELITE',
            iconURL: client.user.displayAvatarURL()
          })
          .setDescription(

            `👤 **MEMBRO:** ${i.user}\n\n` +
            `➕ **INÍCIO:** ${getHour()}\n` +
            `⏹️ **TÉRMINO:** --:--\n` +
            `⏰ **TOTAL:** 00:00`
          )
          .setFooter({
            text: 'EM SERVIÇO'
          });

        const msg = await logs.send({
          embeds: [embed]
        });

        db[id].logMessageId = msg.id;
      }

      return i.reply({
        content: '🟢 Você entrou em serviço',
        ephemeral: true
      });
    }

    /* ================= SAIR ================= */

    if (i.customId === 'sair') {

      if (db[id].start === null) {

        return i.reply({
          content: '❌ Você não está em serviço',
          ephemeral: true
        });
      }

      const tempo = Date.now() - db[id].start;

      db[id].total += tempo;

      /* ===== EDITAR LOG ===== */

      if (
        config.logsChannelId &&
        db[id].logMessageId
      ) {

        try {

          const logs = await client.channels.fetch(config.logsChannelId);

          const msg = await logs.messages.fetch(
            db[id].logMessageId
          );

          const embed = new EmbedBuilder()
            .setColor('#ff0000')
            .setAuthor({
              name: 'ANALISTAS ELITE',
              iconURL: client.user.displayAvatarURL()
            })
            .setDescription(

              `👤 **MEMBRO:** ${i.user}\n\n` +
              `➕ **INÍCIO:** ${new Date(db[id].start).toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit'
              })}\n` +

              `➖ **TÉRMINO:** ${getHour()}\n` +

              `⏰ **TOTAL:** ${format(tempo)}`
            )
            .setFooter({
              text: 'SERVIÇO FINALIZADO'
            });

          await msg.edit({
            embeds: [embed]
          });

        } catch (err) {
          console.log(err);
        }
      }

      db[id].start = null;

      return i.reply({
        content: `🔴 Serviço encerrado\n⏰ ${format(tempo)}`,
        ephemeral: true
      });
    }

    /* ================= HORAS ================= */

    if (i.customId === 'horas') {

      return i.reply({
        content: `📊 Suas horas: ${format(db[id].total)}`,
        ephemeral: true
      });
    }

    /* ================= CONFIG ================= */

    if (i.customId === 'config') {

      if (
        config.adminRole &&
        !i.member.roles.cache.has(config.adminRole)
      ) {

        return i.reply({
          content: '❌ Sem permissão',
          ephemeral: true
        });
      }

      const embed = new EmbedBuilder()
        .setColor('#ff0000')
        .setTitle('⚙️ PAINEL ADMIN')
        .setDescription(
          `👤 Usuário selecionado:\n${
            selectedUser
              ? `<@${selectedUser}>`
              : 'Nenhum'
          }`
        );

      const userRow = new ActionRowBuilder()
        .addComponents(

          new UserSelectMenuBuilder()
            .setCustomId('select_user')
            .setPlaceholder('Selecionar usuário')
        );

      const buttonRow = new ActionRowBuilder()
        .addComponents(

          new ButtonBuilder()
            .setCustomId('add_time')
            .setLabel('Adicionar 1H')
            .setEmoji('➕')
            .setStyle(ButtonStyle.Success),

          new ButtonBuilder()
            .setCustomId('remove_time')
            .setLabel('Remover 1H')
            .setEmoji('➖')
            .setStyle(ButtonStyle.Danger),

          new ButtonBuilder()
            .setCustomId('reset_all')
            .setLabel('Resetar Geral')
            .setEmoji('🗑️')
            .setStyle(ButtonStyle.Secondary)
        );

      return i.reply({
        embeds: [embed],
        components: [userRow, buttonRow],
        ephemeral: true
      });
    }

    /* ================= ADD TIME ================= */

    if (i.customId === 'add_time') {

      if (!selectedUser) {

        return i.reply({
          content: '❌ Selecione um usuário',
          ephemeral: true
        });
      }

      if (!db[selectedUser]) {

        db[selectedUser] = {
          start: null,
          total: 0
        };
      }

      db[selectedUser].total += toMs(1, 0);

      return i.reply({
        content: `✔ +1H adicionada para <@${selectedUser}>`,
        ephemeral: true
      });
    }

    /* ================= REMOVE TIME ================= */

    if (i.customId === 'remove_time') {

      if (!selectedUser) {

        return i.reply({
          content: '❌ Selecione um usuário',
          ephemeral: true
        });
      }

      if (!db[selectedUser]) {

        db[selectedUser] = {
          start: null,
          total: 0
        };
      }

      db[selectedUser].total = Math.max(
        0,
        db[selectedUser].total - toMs(1, 0)
      );

      return i.reply({
        content: `✔ -1H removida de <@${selectedUser}>`,
        ephemeral: true
      });
    }

    /* ================= RESET ALL ================= */

    if (i.customId === 'reset_all') {

      for (const userId in db) {

        db[userId].total = 0;
        db[userId].start = null;
      }

      return i.reply({
        content: '🗑️ Todas as horas resetadas',
        ephemeral: true
      });
    }
  }
});

client.login(TOKEN);