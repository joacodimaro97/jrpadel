/** WhatsApp del club / organización para reservas de horario */
export const RESERVE_WHATSAPP_PHONE = "5492346509101";

export function whatsappReserveUrl(params: {
  dateLabel: string;
  timeStart: string;
  timeEnd: string;
}): string {
  const text = [
    "Hola! Quiero reservar un horario del torneo.",
    `Día: ${params.dateLabel}`,
    `Horario: ${params.timeStart} – ${params.timeEnd}`,
  ].join("\n");

  return `https://wa.me/${RESERVE_WHATSAPP_PHONE}?text=${encodeURIComponent(text)}`;
}
