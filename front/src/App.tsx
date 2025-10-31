// client/src/App.tsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';

const App: React.FC = () => {
  const [sales, setSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSales = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get('http://localhost:5000/api/sales');
      setSales(res.data.results || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al cargar ventas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Al cargar, intentamos pedir ventas (si ya autenticaste)
    fetchSales();
  }, []);

  return (
    <div style={{ padding: '2rem' }}>
      <h1>🛒 Mis Ventas en Mercado Libre</h1>

      {!sales.length && !loading && (
        <div>
          <p>⚠️ No estás autenticado o no tienes ventas.</p>
          <a
            href="http://localhost:5000/auth/login"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-block',
              padding: '10px 20px',
              backgroundColor: '#00a6ff',
              color: 'white',
              textDecoration: 'none',
              borderRadius: '5px',
            }}
          >
            🔑 Iniciar sesión con Mercado Libre
          </a>
        </div>
      )}

      {loading && <p>Cargando ventas...</p>}
      {error && <p style={{ color: 'red' }}>❌ {error}</p>}

      <ul>
        {sales.map((order) => (
          <li key={order.id} style={{ marginBottom: '1rem', border: '1px solid #ccc', padding: '1rem' }}>
            <strong>Orden #{order.id}</strong><br />
            Total: ${order.total_amount} {order.currency_id}<br />
            Estado: {order.status}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default App;