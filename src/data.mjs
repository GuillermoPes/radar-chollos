// Rutas de amazon.es (verificadas con `npm run verify`) y datos estáticos de la web.
export const CATS = [['electronics', 'Electrónica'], ['computers', 'Informática'], ['videogames', 'Videojuegos'], ['toys', 'Juguetes'], ['kitchen', 'Cocina'], ['sports', 'Deporte'], ['beauty', 'Belleza'], ['books', 'Libros']];

export const HUBS = [
  { id: 'bestsellers', nombre: 'Más vendidos', path: '/gp/bestsellers', frase: 'Lo que más se compra ahora mismo en Amazon España, por categoría y actualizado cada hora.' },
  { id: 'movers-and-shakers', nombre: 'Tendencias', path: '/gp/movers-and-shakers', frase: 'Los productos que más suben en ventas en las últimas 24 horas: ahí suelen estar los chollos.' },
  { id: 'most-wished-for', nombre: 'Más deseados', path: '/gp/most-wished-for', frase: 'Lo que más gente guarda en sus listas de deseos: buen termómetro antes de comprar.' },
  { id: 'most-gifted', nombre: 'Más regalados', path: '/gp/most-gifted', frase: 'Los productos más comprados como regalo, útil para acertar sin pensar demasiado.' },
  { id: 'new-releases', nombre: 'Novedades', path: '/gp/new-releases', frase: 'Los lanzamientos más vendidos de cada categoría.' },
];

export const OTROS = [
  { id: 'ofertas', nombre: 'Ofertas del día', path: '/deals', frase: 'Las ofertas con cuenta atrás de Amazon: miran la fecha de fin y el porcentaje de reclamadas.' },
  { id: 'reacondicionados', nombre: 'Reacondicionados (Amazon Renewed)', path: '/amazon-renewed', frase: 'Productos revisados y con garantía, normalmente bastante más baratos que nuevos.' },
  { id: 'segunda-mano', nombre: 'Segunda mano', path: '/Amazon-Segunda-mano/b?node=1951051031', frase: 'Artículos usados en distintos estados, con la mejor relación calidad-precio si sabes qué mirar.' },
];

export const hubUrl = (h, cat) => (cat ? `${h.path}/${cat}` : h.path);
export const todasLasRutas = () => [...HUBS.flatMap((h) => [hubUrl(h), ...CATS.map(([c]) => hubUrl(h, c))]), ...OTROS.map((o) => o.path)];

// Regalos por precio (céntimos en rh=p_36)
export const TRAMOS = [10, 20, 30, 50, 100];
export const PARA = [['Para ella', 'regalos para ella'], ['Para él', 'regalos para él'], ['Para niños', 'regalos para niños'], ['Gamers', 'regalos gamer'], ['Cocina', 'regalos cocina'], ['Tecnología', 'regalos tecnología']];
export const regaloUrl = (q, euros) => `/s?k=${encodeURIComponent(q)}&rh=p_36%3A-${euros * 100}`;
