import { useEffect, useState } from 'react';

// Un componente que se repinta cada `cada` ms y le pasa la hora a su hijo (bloque 12). Así solo se
// repinta el cronómetro o la cuenta atrás, no toda la lista de la sesión cada segundo.
// Uso: <Reloj>{(ahora) => <Text>{…}</Text>}</Reloj>
export default function Reloj({ cada = 1000, children }) {
  const [ahora, setAhora] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), cada);
    return () => clearInterval(t);
  }, [cada]);
  return children(ahora);
}
