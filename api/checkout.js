const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();

  const { productId, quantity = 1 } = req.body;

  const products = {
    roller: {
      name: 'The Roller — Enrichment Toy',
      description: 'Treat-dispensing enrichment roller. Activates foraging instinct.',
      price: 1999,
    },
    pulse: {
      name: 'The Pulse — Interactive Ball',
      description: 'Mimics prey movement to activate the chase instinct.',
      price: 1999,
    },
    bundle: {
      name: 'The Lab Bundle',
      description: 'Complete enrichment protocol. Both toys plus progressive difficulty guide.',
      price: 4499,
    }
  };

  const product = products[productId];
  if (!product) return res.status(400).json({ error: 'Invalid product' });

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [{
      price_data: {
        currency: 'gbp',
        product_data: {
          name: product.name,
          description: product.description,
        },
        unit_amount: product.price,
      },
      quantity,
    }],
    mode: 'payment',
    success_url: `${process.env.DOMAIN}/success.html?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.DOMAIN}`,
    shipping_address_collection: {
      allowed_countries: ['GB'],
    },
    custom_text: {
      submit: { message: 'Your order will be dispatched within 24 hours.' }
    }
  });

  res.json({ url: session.url });
};
