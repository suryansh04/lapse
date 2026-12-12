// Sorts names the way people expect: "apple" next to "Apple", "Item 2" before "Item 10".
// MongoDB's default compares bytes, so every capital letter comes before "a".
export const nameCollation = { locale: 'en', strength: 2, numericOrdering: true };
