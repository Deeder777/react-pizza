import type { Pizza } from '../types/pizza';

import cheeseburgerImg from '../assets/pizzas/cheeseburger.png';
import cheeseImg from '../assets/pizzas/cheese.png';
import mexicanImg from '../assets/pizzas/mexican.png';
import shrimpImg from '../assets/pizzas/shrimp.png';
import chickenImg from '../assets/pizzas/chicken.png';

// Hardcoded for now. In Lesson 7 this exact array shape will come from
// a fetch() call instead — that's why we bothered typing it properly
// now: the component that renders this won't need to change later.
//
// Note: the design mockup didn't specify which category each pizza
// belongs to, so those assignments below are a reasonable guess on
// my part, not something extracted from the file. Sizes and types
// deliberately differ between items — not every pizza offers the
// full range, and the UI has to hold up either way.
export const pizzas: Pizza[] = [
  {
    id: '1',
    title: 'Чизбургер-пицца',
    price: 395,
    imageUrl: cheeseburgerImg,
    sizes: [26, 30, 40],
    types: [0, 1],
    category: 0,
  },
  {
    id: '2',
    title: 'Сырная',
    price: 245,
    imageUrl: cheeseImg,
    sizes: [26, 30], // only two sizes on purpose — see note above
    types: [0, 1],
    category: 1,
  },
  {
    id: '3',
    title: 'Мексиканская',
    price: 445,
    imageUrl: mexicanImg,
    sizes: [26, 30, 40],
    types: [1], // traditional dough only
    category: 3,
  },
  {
    id: '4',
    title: 'Креветки по-азиатски',
    price: 450,
    imageUrl: shrimpImg,
    sizes: [26, 30, 40],
    types: [0, 1],
    category: 0,
  },
  {
    id: '5',
    title: 'Сырный цыпленок',
    price: 385,
    imageUrl: chickenImg,
    sizes: [26, 30, 40],
    types: [0, 1],
    category: 0,
  },
];
