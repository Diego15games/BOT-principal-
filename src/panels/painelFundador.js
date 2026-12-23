import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} from 'discord.js';

export function painelFundador() {
  const embed = new EmbedBuilder()
    .setColor('#FF0000')
    .setTitle('👑 Painel do Fundador')
    .setDescription('Painel de controle supremo e ações administrativas.');

  
  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('dono_status')
      .setLabel('Status do Bot')
      .setEmoji('📊')
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId('dono_anuncio')
      .setLabel('Enviar Anúncio')
      .setEmoji('📢')
      .setStyle(ButtonStyle.Success)
  );

  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('dono_ping')
      .setLabel('Ver Latência')
      .setEmoji('🏓')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('dono_desligar')
      .setLabel('Desligar Bot')
      .setEmoji('🔌')
      .setStyle(ButtonStyle.Danger)
  );

  const row3 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('painel_staff')
      .setLabel('Voltar')
      .setEmoji('⬅️')
      .setStyle(ButtonStyle.Secondary)
  );

  return {
    embeds: [embed],
    components: [row1, row2, row3],
    flags: 64
  };

}
