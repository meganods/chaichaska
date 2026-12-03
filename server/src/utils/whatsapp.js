const env = require('../config/env');

function formatCurrency(amount) {
  return `₹${Number(amount).toFixed(2).replace(/\.00$/, '')}`;
}

function buildWhatsAppOrderSummary(order, items) {
  const lines = [
    `*${env.cafeName.toUpperCase()} - NEW ORDER REQUEST*`,
    `Order Ref: *${order.order_reference}*`,
    `Customer: ${order.customer_name}`,
    `Phone: ${order.customer_phone}`,
  ];

  if (order.office_number) {
    lines.push(`Office No: ${order.office_number}`);
  }

  lines.push('', '*Order Items:*');

  for (const item of items) {
    lines.push(
      `• ${item.product_name} × ${item.quantity} = ${formatCurrency(item.line_total)}`
    );
  }

  lines.push('');
  lines.push(`*Subtotal: ${formatCurrency(order.subtotal)}*`);
  lines.push(
    `Payment: ${
      order.payment_method === 'upi_qr'
        ? 'UPI QR Payment (sending payment screenshot)'
        : 'Pay at Café (Cash / Counter UPI)'
    }`
  );

  if (order.instructions) {
    lines.push(`Notes: ${order.instructions}`);
  }

  lines.push('');
  lines.push('Status: Pending Cafe Confirmation');
  lines.push('Please confirm availability and preparation time. Har Sip Mein Chaska!');

  return lines.join('\n');
}

function buildWhatsAppUrl(order, items) {
  const message = buildWhatsAppOrderSummary(order, items);
  return {
    message,
    url: `https://wa.me/${env.whatsappNumber}?text=${encodeURIComponent(message)}`,
  };
}

module.exports = {
  buildWhatsAppOrderSummary,
  buildWhatsAppUrl,
};
