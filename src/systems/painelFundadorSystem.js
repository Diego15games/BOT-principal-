import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  MessageFlags
} from 'discord.js';
import { MongoClient } from 'mongodb';

const privateReply = { flags: MessageFlags.Ephemeral };
const rascunhosAnuncio = new Map();

function getRascunho(userId) {
  if (!rascunhosAnuncio.has(userId)) {
    rascunhosAnuncio.set(userId, {
      titulo: null,
      descricao: null,
      imagem: null,
      cor: '#5865F2',
      canalId: null,
      mencoes: null
    });
  }
  return rascunhosAnuncio.get(userId);
}

function formatarUptime(ms) {
  const totalSeg = Math.floor(ms / 1000);
  const horas = Math.floor(totalSeg / 3600);
  const minutos = Math.floor((totalSeg % 3600) / 60);
  const segundos = totalSeg % 60;
  return `${horas}h ${minutos}m ${segundos}s`;
}

function montarPainelAnuncio(dados) {
  const embed = new EmbedBuilder()
    .setColor(dados.cor || '#5865F2')
    .setTitle('📢 Painel de Anúncios do Fundador')
    .setDescription(
      'Configure os detalhes abaixo e clique em **Pré-visualização** ou **Enviar Anúncio**.\n\n' +
      `📝 **Título:** ${dados.titulo ? dados.titulo : '*Não definido*'}\n` +
      `📄 **Descrição:** ${dados.descricao ? (dados.descricao.length > 80 ? dados.descricao.slice(0, 80) + '...' : dados.descricao) : '*Não definida*'}\n` +
      `🖼️ **Imagem:** ${dados.imagem ? `[Link configurado](${dados.imagem})` : '*Nenhuma*'}\n` +
      `🎨 **Cor:** \`${dados.cor || '#5865F2'}\`\n` +
      `📌 **Canal:** ${dados.canalId ? `<#${dados.canalId}> (\`${dados.canalId}\`)` : '*Não definido*'}\n` +
      `👥 **Menções:** ${dados.mencoes ? dados.mencoes : '*Nenhuma*'}`
    );

  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('anuncio_btn_titulo').setLabel('Título').setEmoji('📝').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('anuncio_btn_desc').setLabel('Descrição').setEmoji('📄').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('anuncio_btn_img').setLabel('Imagem').setEmoji('🖼️').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('anuncio_btn_cor').setLabel('Cor').setEmoji('🎨').setStyle(ButtonStyle.Secondary)
  );

  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('anuncio_btn_canal').setLabel('Canal').setEmoji('📌').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('anuncio_btn_mencoes').setLabel('Menções').setEmoji('👥').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('anuncio_btn_preview').setLabel('Pré-visualização').setEmoji('👀').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('anuncio_btn_enviar').setLabel('Enviar Anúncio').setEmoji('📤').setStyle(ButtonStyle.Success)
  );

  const row3 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('staff_dono').setLabel('Voltar ao Fundador').setEmoji('⬅️').setStyle(ButtonStyle.Danger)
  );

  return { embeds: [embed], components: [row1, row2, row3] };
}

function montarEmbedFinal(dados) {
  const embed = new EmbedBuilder().setColor(dados.cor || '#5865F2');
  if (dados.titulo) embed.setTitle(dados.titulo);
  
  let textoFinal = dados.descricao || '';
  if (dados.mencoes) {
    textoFinal = textoFinal ? `${textoFinal}\n\n${dados.mencoes}` : dados.mencoes;
  }
  if (textoFinal) embed.setDescription(textoFinal);
  if (dados.imagem) embed.setImage(dados.imagem);
  return embed;
}

export async function executarFundadorInteracao(interaction) {
  const id = interaction.customId;
  if (!id) return false;

  // --- BOTÕES PRINCIPAIS DO FUNDADOR ---
  if (interaction.isButton()) {
    if (id === 'dono_status') {
      const inicio = Date.now();
      await interaction.deferReply(privateReply);
      const velocidade = Date.now() - inicio;

      let mongoTexto = '🔴 Desconectado';
      try {
        if (process.env.MONGO_URI) {
          const mInicio = Date.now();
          const tempClient = new MongoClient(process.env.MONGO_URI);
          await tempClient.connect();
          await tempClient.db().admin().ping();
          await tempClient.close();
          mongoTexto = `🟢 Online (${Date.now() - mInicio}ms)`;
        }
      } catch {
        mongoTexto = '🟡 Erro ao medir';
      }

      const ramMB = (process.memoryUsage().rss / 1024 / 1024).toFixed(2);
      const wsPing = interaction.client.ws.ping;
      const uptime = formatarUptime(interaction.client.uptime || 0);

      const embed = new EmbedBuilder()
        .setColor('#2ECC71')
        .setTitle('📊 Status Completo do Bot')
        .setDescription(
          `⚡ **Velocidade de Resposta:** \`${velocidade}ms\`\n` +
          `🔌 **Ping do Bot (WebSocket):** \`${wsPing}ms\`\n` +
          `🍃 **Resposta do MongoDB:** \`${mongoTexto}\`\n` +
          `💾 **Memória RAM:** \`${ramMB} MB\`\n` +
          `⏰ **Tempo Online (Uptime):** \`${uptime}\``
        )
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
      return true;
    }

    if (id === 'dono_ping') {
      const inicio = Date.now();
      await interaction.deferReply(privateReply);
      const respostaMs = Date.now() - inicio;
      const wsPing = interaction.client.ws.ping;

      const embed = new EmbedBuilder()
        .setColor('#3498DB')
        .setTitle('🏓 Latência do Sistema')
        .setDescription(
          `⚡ **Resposta da Mensagem:** \`${respostaMs}ms\`\n` +
          `🔌 **WebSocket Discord:** \`${wsPing}ms\``
        );

      await interaction.editReply({ embeds: [embed] });
      return true;
    }

    if (id === 'dono_desligar') {
      await interaction.reply({
        content: '🔌 **Desligamento iniciado pelo Fundador.** Encerrando processo no Termux...',
        ...privateReply
      });
      setTimeout(() => process.exit(0), 1000);
      return true;
    }

    if (id === 'dono_anuncio') {
      const dados = getRascunho(interaction.user.id);
      await interaction.reply({ content: '✅ **Configuração salva!**', ...montarPainelAnuncio(dados), ...privateReply });
      return true;
    }

    // --- BOTÕES DE CONFIGURAÇÃO DO ANÚNCIO ---
    if (id === 'anuncio_btn_titulo') {
      const dados = getRascunho(interaction.user.id);
      const modal = new ModalBuilder().setCustomId('anuncio_modal_titulo').setTitle('Configurar Título');
      const input = new TextInputBuilder()
        .setCustomId('valor')
        .setLabel('Título do Anúncio')
        .setStyle(TextInputStyle.Short)
        .setMaxLength(256)
        .setRequired(false);
      if (dados.titulo) input.setValue(dados.titulo);
      modal.addComponents(new ActionRowBuilder().addComponents(input));
      await interaction.showModal(modal);
      return true;
    }

    if (id === 'anuncio_btn_desc') {
      const dados = getRascunho(interaction.user.id);
      const modal = new ModalBuilder().setCustomId('anuncio_modal_desc').setTitle('Configurar Descrição');
      const input = new TextInputBuilder()
        .setCustomId('valor')
        .setLabel('Texto principal (suporta Enter)')
        .setStyle(TextInputStyle.Paragraph)
        .setMaxLength(4000)
        .setRequired(false);
      if (dados.descricao) input.setValue(dados.descricao);
      modal.addComponents(new ActionRowBuilder().addComponents(input));
      await interaction.showModal(modal);
      return true;
    }

    if (id === 'anuncio_btn_img') {
      const dados = getRascunho(interaction.user.id);
      const modal = new ModalBuilder().setCustomId('anuncio_modal_img').setTitle('Configurar Imagem/Banner');
      const input = new TextInputBuilder()
        .setCustomId('valor')
        .setLabel('URL da Imagem (https://...)')
        .setStyle(TextInputStyle.Short)
        .setRequired(false);
      if (dados.imagem) input.setValue(dados.imagem);
      modal.addComponents(new ActionRowBuilder().addComponents(input));
      await interaction.showModal(modal);
      return true;
    }

    if (id === 'anuncio_btn_cor') {
      const dados = getRascunho(interaction.user.id);
      const modal = new ModalBuilder().setCustomId('anuncio_modal_cor').setTitle('Configurar Cor da Embed');
      const input = new TextInputBuilder()
        .setCustomId('valor')
        .setLabel('Cor Hexadecimal (ex: #FF0000)')
        .setStyle(TextInputStyle.Short)
        .setMaxLength(7)
        .setValue(dados.cor || '#5865F2')
        .setRequired(true);
      modal.addComponents(new ActionRowBuilder().addComponents(input));
      await interaction.showModal(modal);
      return true;
    }

    if (id === 'anuncio_btn_canal') {
      const dados = getRascunho(interaction.user.id);
      const modal = new ModalBuilder().setCustomId('anuncio_modal_canal').setTitle('Configurar Canal de Envio');
      const input = new TextInputBuilder()
        .setCustomId('valor')
        .setLabel('ID do Canal de Texto')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);
      if (dados.canalId) input.setValue(dados.canalId);
      modal.addComponents(new ActionRowBuilder().addComponents(input));
      await interaction.showModal(modal);
      return true;
    }

    if (id === 'anuncio_btn_mencoes') {
      const dados = getRascunho(interaction.user.id);
      const modal = new ModalBuilder().setCustomId('anuncio_modal_mencoes').setTitle('Configurar Menções');
      const input = new TextInputBuilder()
        .setCustomId('valor')
        .setLabel('@everyone, @here ou IDs separados por vírgula')
        .setStyle(TextInputStyle.Short)
        .setRequired(false);
      if (dados.mencoes) input.setValue(dados.mencoes);
      modal.addComponents(new ActionRowBuilder().addComponents(input));
      await interaction.showModal(modal);
      return true;
    }

    if (id === 'anuncio_btn_preview') {
      const dados = getRascunho(interaction.user.id);
      if (!dados.titulo && !dados.descricao && !dados.imagem) {
        await interaction.reply({
          content: '❌ Defina pelo menos um **Título**, **Descrição** ou **Imagem** antes de pré-visualizar.',
          ...privateReply
        });
        return true;
      }

      const embed = montarEmbedFinal(dados);
      await interaction.reply({
        content: '👀 **Pré-visualização do Anúncio:**',
        embeds: [embed],
        ...privateReply
      });
      return true;
    }

    if (id === 'anuncio_btn_enviar') {
      const dados = getRascunho(interaction.user.id);
      if (!dados.canalId) {
        await interaction.reply({
          content: '❌ Configure o **Canal** onde o anúncio será enviado primeiro.',
          ...privateReply
        });
        return true;
      }
      if (!dados.titulo && !dados.descricao && !dados.imagem) {
        await interaction.reply({
          content: '❌ Defina pelo menos um **Título**, **Descrição** ou **Imagem** antes de enviar.',
          ...privateReply
        });
        return true;
      }

      const canal = interaction.guild.channels.cache.get(dados.canalId) ||
        await interaction.guild.channels.fetch(dados.canalId).catch(() => null);

      if (!canal || !canal.isTextBased()) {
        await interaction.reply({
          content: '❌ Canal não encontrado ou inválido. Verifique o ID informado.',
          ...privateReply
        });
        return true;
      }

      const embed = montarEmbedFinal(dados);
      await canal.send({
        content: undefined,
        embeds: [embed]
      });

      await interaction.reply({
        content: `✅ **Anúncio enviado com sucesso** em <#${canal.id}>!`,
        ...privateReply
      });
      return true;
    }
  }

  // --- MODALS DE CONFIGURAÇÃO DO ANÚNCIO ---
  if (interaction.isModalSubmit() && id.startsWith('anuncio_modal_')) {
    const dados = getRascunho(interaction.user.id);
    const valor = interaction.fields.getTextInputValue('valor').trim();

    if (id === 'anuncio_modal_titulo') dados.titulo = valor || null;
    if (id === 'anuncio_modal_desc') dados.descricao = valor || null;

    if (id === 'anuncio_modal_img') {
      if (valor && !/^https?:\/\/.+/i.test(valor)) {
        await interaction.reply({ content: '❌ A URL da imagem precisa começar com `http://` ou `https://`.', ...privateReply });
        return true;
      }
      dados.imagem = valor || null;
    }

    if (id === 'anuncio_modal_cor') {
      if (!/^#[0-9A-Fa-f]{6}$/.test(valor)) {
        await interaction.reply({ content: '❌ Cor inválida! Use o formato hexadecimal com `#`, exemplo: `#FF0000`.', ...privateReply });
        return true;
      }
      dados.cor = valor.toUpperCase();
    }

    if (id === 'anuncio_modal_canal') {
      const limpo = valor.replace(/[<#>]/g, '');
      if (!/^\d{17,20}$/.test(limpo)) {
        await interaction.reply({ content: '❌ ID de canal inválido. Cole apenas os números do ID do canal.', ...privateReply });
        return true;
      }
      dados.canalId = limpo;
    }

    if (id === 'anuncio_modal_mencoes') {
      if (!valor) {
        dados.mencoes = null;
      } else {
        const partes = valor.split(/[\s,]+/).filter(Boolean);
        const formatadas = partes.map((item) => {
          if (item === '@everyone' || item === '@here') return item;
          if (/^<(@&?|#)\d+>$/.test(item)) return item;
          if (/^\d{17,20}$/.test(item)) {
            const cargo = interaction.guild.roles.cache.get(item);
            return cargo ? `<@&${item}>` : `<@${item}>`;
          }
          return item;
        });
        dados.mencoes = formatadas.join(' ');
      }
    }

    await interaction.update(montarPainelAnuncio(dados));
    return true;
  }

  return false;
}
