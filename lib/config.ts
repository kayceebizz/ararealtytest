export const RES = ['Apartment', 'Builder Floor', 'Independent House', 'Villa', 'Penthouse', 'Plot', 'Other residential']
export const COM = ['Office Space', 'Retail Shop', 'Showroom', 'SCO Plot', 'Commercial Building', 'Warehouse', 'Industrial Property', 'Other commercial']
const yn = ['Yes', 'No'], fur = ['Unfurnished', 'Semi-furnished', 'Furnished'], face = ['North', 'South', 'East', 'West', 'North-East', 'North-West', 'South-East', 'South-West']
export const FIELDS: any = {
  bhk: { l: 'BHK', t: 'number' }, bathrooms: { l: 'Bathrooms', t: 'number' }, balconies: { l: 'Balconies', t: 'number' }, area_sqft: { l: 'Area (sq ft)', t: 'number' },
  carpet_area: { l: 'Carpet area (sq ft)', t: 'number' }, builtup_area: { l: 'Built-up area (sq ft)', t: 'number' }, super_area: { l: 'Super area (sq ft)', t: 'number' },
  plot_area: { l: 'Plot area (sq yd)', t: 'number' }, dimensions: { l: 'Dimensions', t: 'text' }, road_width: { l: 'Road width (ft)', t: 'number' }, floor: { l: 'Floor', t: 'number' },
  total_floors: { l: 'Total floors', t: 'number' }, furnishing: { l: 'Furnishing', t: 'select', o: fur }, facing: { l: 'Facing', t: 'select', o: face }, parking: { l: 'Parking', t: 'text' },
  lift: { l: 'Lift', t: 'select', o: yn }, corner_plot: { l: 'Corner plot', t: 'select', o: yn }, land_use: { l: 'Land use', t: 'text' }, ownership: { l: 'Ownership type', t: 'text' },
  cabins: { l: 'Cabins', t: 'number' }, workstations: { l: 'Workstations', t: 'number' }, reception: { l: 'Reception', t: 'select', o: yn }, conference_rooms: { l: 'Conference rooms', t: 'number' },
  washrooms: { l: 'Washrooms', t: 'number' }, power_backup: { l: 'Power backup', t: 'select', o: yn }, age: { l: 'Property age (years)', t: 'number' }, possession: { l: 'Possession', t: 'text' },
  height: { l: 'Clear height (ft)', t: 'number' }, loading_docks: { l: 'Loading docks', t: 'number' }, frontage: { l: 'Frontage (ft)', t: 'number' }
}
const home = ['bhk', 'bathrooms', 'balconies', 'carpet_area', 'builtup_area', 'floor', 'total_floors', 'lift', 'parking', 'furnishing', 'facing', 'age', 'possession']
const house = ['bhk', 'bathrooms', 'balconies', 'plot_area', 'builtup_area', 'total_floors', 'parking', 'furnishing', 'facing', 'age', 'possession']
const plot = ['plot_area', 'dimensions', 'facing', 'road_width', 'land_use', 'corner_plot', 'ownership']
const office = ['super_area', 'carpet_area', 'floor', 'cabins', 'workstations', 'reception', 'conference_rooms', 'washrooms', 'power_backup', 'furnishing', 'parking']
const shop = ['super_area', 'carpet_area', 'floor', 'frontage', 'washrooms', 'power_backup', 'parking', 'furnishing']
export const TYPES: any = { 'Apartment': home, 'Penthouse': home, 'Builder Floor': home, 'Independent House': house, 'Villa': house, 'Plot': plot, 'SCO Plot': plot,
  'Office Space': office, 'Retail Shop': shop, 'Showroom': shop, 'Commercial Building': ['plot_area', 'builtup_area', 'total_floors', 'parking', 'power_backup', 'age', 'ownership'],
  'Warehouse': ['super_area', 'height', 'loading_docks', 'power_backup', 'parking', 'road_width'], 'Industrial Property': ['plot_area', 'builtup_area', 'height', 'power_backup', 'road_width', 'ownership'],
  'Other residential': ['bhk', 'area_sqft', 'furnishing', 'facing'], 'Other commercial': ['area_sqft', 'furnishing', 'parking'] }
