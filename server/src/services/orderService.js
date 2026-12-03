const orderModel = require('../models/orderModel');
const { sanitizeText, validatePhone } = require('../utils/validators');
const { ValidationError } = require('../utils/errors');
const { buildWhatsAppUrl } = require('../utils/whatsapp');

const ALLOWED_PAYMENT_METHODS = ['upi_qr', 'pay_at_cafe'];

async function placeCustomerOrder(payload) {
  const customerName = sanitizeText(payload.customer_name || payload.customerName, 120);
  if (customerName.length < 2) {
    throw new ValidationError('Please enter your name (at least 2 characters).');
  }

  const customerPhone = validatePhone(payload.customer_phone || payload.customerPhone);
  const officeNumber = sanitizeText(payload.office_number || payload.officeNumber || '', 80);
  const instructions = sanitizeText(payload.instructions || payload.notes || '', 500);
  const rawPaymentMethod = sanitizeText(
    payload.payment_method || payload.paymentMethod || 'pay_at_cafe',
    30
  ).toLowerCase();
  const paymentMethod = ALLOWED_PAYMENT_METHODS.includes(rawPaymentMethod)
    ? rawPaymentMethod
    : 'pay_at_cafe';
  const items = payload.items;

  const { order, items: savedItems } = await orderModel.createOrderTransactional({
    customer_name: customerName,
    customer_phone: customerPhone,
    office_number: officeNumber,
    instructions,
    payment_method: paymentMethod,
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
