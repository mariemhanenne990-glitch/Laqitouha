/** Normalises a Mauritanian mobile number to its 8 local digits, or returns null if invalid. */
export function normalizeMrPhone(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.startsWith("00222")) d = d.slice(5);
  else if (d.startsWith("222") && d.length === 11) d = d.slice(3);
  return /^[234]\d{7}$/.test(d) ? d : null;
}

export function formatMrPhone(local: string): string {
  return `+222 ${local.slice(0, 2)} ${local.slice(2, 4)} ${local.slice(4, 6)} ${local.slice(6, 8)}`;
}

export function whatsappLink(local: string, text: string): string {
  return `https://wa.me/222${local}?text=${encodeURIComponent(text)}`;
}

export function whatsappShareLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
