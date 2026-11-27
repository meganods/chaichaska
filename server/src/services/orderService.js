const orderModel = require('../models/orderModel');
const { sanitizeText, validatePhone } = require('../utils/validators');
const { ValidationError } = require('../utils/errors');
const { buildWhatsAppUrl } = require('../utils/whatsapp');

async function placeCustomerOrder(payload) {
  const customerName = sanitizeText(payload.customer_name || payload.customerName, 120);
  if (customerName.length < 2) {
    throw new ValidationError('Please enter your name (at least 2 characters).');
  }

  const customerPhone = validatePhone(payload.customer_phone || payload.customerPhone);
  const instructions = sanitizeText(payload.instructions || payload.notes || '', 500);
  const items = payload.items;

  const { order, items: savedItems } = await orderModel.createOrderTransactional({
    customer_name: customerName,
    customer_phone: customerPhone,
    instructions,
    items,
  });

  const whatsapp = buildWhatsAppUrl(order, savedItems);

  return {
    order: {
      ...order,
      items: savedItems,
    },
    whatsapp,
  };
}

module.exports = {
  placeCustomerOrder,
};
