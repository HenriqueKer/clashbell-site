// Nice classification — short plain-English labels for the 45 classes.
export const NICE = [null,
    'Chemicals', 'Paints & coatings', 'Cosmetics & cleaning', 'Lubricants & fuels', 'Pharma & supplements',
    'Metal goods', 'Machinery', 'Hand tools', 'Software & electronics', 'Medical devices',
    'Lighting & appliances', 'Vehicles', 'Firearms & fireworks', 'Jewelry & watches', 'Musical instruments',
    'Paper & printed goods', 'Rubber & plastics', 'Leather goods & bags', 'Building materials', 'Furniture',
    'Housewares & glass', 'Ropes & fibers', 'Yarns & threads', 'Fabrics & bedding', 'Clothing & footwear',
    'Lace & accessories', 'Carpets & rugs', 'Toys & sports gear', 'Meat, dairy & snacks', 'Coffee, bakery & staples',
    'Fresh produce & pet food', 'Beer & soft drinks', 'Wine & spirits', 'Tobacco & vapes', 'Advertising & retail',
    'Finance & insurance', 'Construction & repair', 'Telecom', 'Transport & travel', 'Material treatment',
    'Education & entertainment', 'SaaS & tech services', 'Restaurants & hotels', 'Medical & beauty services', 'Legal & personal services',
];

export const classChips = (selected = []) => NICE.map((label, n) => (n ? `<label title="Class ${n}"><input type="checkbox" value="${n}" ${selected.includes(n) ? 'checked' : ''}><span>${n} · ${label}</span></label>` : '')).join('');
