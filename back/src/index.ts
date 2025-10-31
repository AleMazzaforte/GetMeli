// server/src/index.ts
import express from 'express';
import cors from 'cors';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT ;

app.use(cors());
app.use(express.json());

const ML_AUTH_URL = 'https://auth.mercadolibre.com.ar/authorization';
const ML_TOKEN_URL = 'https://api.mercadolibre.com/oauth/token';
const ML_API_URL = 'https://api.mercadolibre.com';

// Paso 1: Redirigir a Mercado Libre para autorizar
app.get('/auth/login', (req, res) => {
  const url = `${ML_AUTH_URL}?response_type=code&client_id=${process.env.ML_CLIENT_ID}&redirect_uri=${process.env.ML_REDIRECT_URI}`;
  res.redirect(url);
});

// Paso 2: Recibir el código y obtener el token
app.get('/auth/callback', async (req, res) => {
  const { code } = req.query;

  if (!code) {
    return res.status(400).json({ error: 'No se recibió el código de autorización' });
  }

  try {
    const tokenResponse = await axios.post(ML_TOKEN_URL, {
      grant_type: 'authorization_code',
      client_id: process.env.ML_CLIENT_ID,
      client_secret: process.env.ML_CLIENT_SECRET,
      code,
      redirect_uri: process.env.ML_REDIRECT_URI,
    });

    const { access_token, refresh_token } = tokenResponse.data;

    // Guardar tokens en memoria (en producción: base de datos segura)
    (app as any).mlAccessToken = access_token;
    (app as any).mlRefreshToken = refresh_token;

    res.json({ message: '¡Autenticación exitosa! Ahora puedes pedir tus ventas.', tokens: { access_token } });
  } catch (error: any) {
    console.error('Error al obtener token:', error.response?.data || error.message);
    res.status(500).json({ error: 'Falló la autenticación con Mercado Libre' });
  }
});

// Paso 3: Obtener tus ventas (órdenes)
app.get('/api/sales', async (req, res) => {
  const accessToken = (app as any).mlAccessToken;

  if (!accessToken) {
    return res.status(401).json({ error: 'No autenticado. Primero ve a /auth/login' });
  }

  try {
    // Obtener tu user_id
    const userRes = await axios.get(`${ML_API_URL}/users/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const userId = userRes.data.id;

    // Obtener órdenes
    const ordersRes = await axios.get(`${ML_API_URL}/orders/search`, {
      params: { seller: userId },
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    res.json(ordersRes.data);
  } catch (error: any) {
    console.error('Error al obtener ventas:', error.response?.data || error.message);
    res.status(500).json({ error: 'No se pudieron cargar las ventas' });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
  console.log(`👉 Ve a http://localhost:${PORT}/auth/login para autenticarte`);
});