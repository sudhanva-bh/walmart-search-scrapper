const qtyRegex = /(\d+(?:\.\d+)?)\s?(oz|fl oz|lb|lbs|g|kg|ml|l|pack|ct|count)/i;

export default (title, explicit) => {
  const match = (explicit && explicit.match(qtyRegex)) || title.match(qtyRegex);
  return {
    quantity: match ? parseFloat(match[1]) : null,
    unit: match ? match[2].toLowerCase() : null,
  };
};
