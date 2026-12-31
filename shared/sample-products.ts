import type { Product } from './types'

export const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'loud-lemon', name: 'Loud Lemon', description: 'Cloudy, sharp and properly sour.',
    fruit: 'Lemon', fizz: 'Big', juice: 12, notes: ['Zesty', 'Cloudy', 'Sour'],
    ingredients: 'Carbonated water, lemon juice (12%), cane sugar, citric acid, natural lemon flavouring',
    calories: 92, sugar: 22, priceCents: 250, stock: 48
  },
  {
    id: 'very-cherry', name: 'Very Cherry', description: 'Dark cherries, soft bubbles and a sweet finish.',
    fruit: 'Cherry', fizz: 'Soft', juice: 15, notes: ['Juicy', 'Dark', 'Sweet'],
    ingredients: 'Carbonated water, cherry juice (15%), cane sugar, citric acid, natural cherry flavouring',
    calories: 100, sugar: 24, priceCents: 275, stock: 36
  },
  {
    id: 'super-lime', name: 'Super Lime', description: 'Crisp, tangy and best with too much ice.',
    fruit: 'Lime', fizz: 'Big', juice: 10, notes: ['Tangy', 'Crisp', 'Cold'],
    ingredients: 'Carbonated water, lime juice (10%), cane sugar, citric acid, natural lime flavouring',
    calories: 88, sugar: 21, priceCents: 250, stock: 3
  },
  {
    id: 'deep-blue', name: 'Deep Blue', description: 'Ripe blueberries with a smooth, bold fizz.',
    fruit: 'Blueberry', fizz: 'Medium', juice: 18, notes: ['Ripe', 'Smooth', 'Bold'],
    ingredients: 'Carbonated water, blueberry juice (18%), cane sugar, citric acid, natural blueberry flavouring',
    calories: 96, sugar: 23, priceCents: 300, stock: 24
  }
]
