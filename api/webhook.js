const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// Vercel: disable body parsing so we can read the raw buffer for signature verification
module.exports.config = {
  api: {
    bodyParser: false,
  },
};

function getRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();

  const sig = req.headers['stripe-signature'];
  const rawBody = await getRawBody(req);

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error(`Webhook signature verification failed: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;

    const email = session.customer_details?.email || 'N/A';
    const shipping = session.shipping_details?.address
      ? [
          session.shipping_details.address.line1,
          session.shipping_details.address.line2,
          session.shipping_details.address.city,
          session.shipping_details.address.postal_code,
          session.shipping_details.address.country,
        ]
          .filter(Boolean)
          .join(', ')
      : 'N/A';

    // Retrieve line items to get the product name
    const lineItems = await stripe.checkout.sessions.listLineItems(session.id);
    const productName = lineItems.data[0]?.description || 'N/A';
    const amountPaid = `£${(session.amount_total / 100).toFixed(2)}`;

    console.log('=== NEW ORDER ===');
    console.log(`Email:        ${email}`);
    console.log(`Shipping:     ${shipping}`);
    console.log(`Product:      ${productName}`);
    console.log(`Amount Paid:  ${amountPaid}`);
    console.log('================');
  }

  res.json({ received: true });
};
