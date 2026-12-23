-- Fictional taxonomy fixtures for local development.

INSERT OR IGNORE INTO towns (id, slug, name, status) VALUES
  (1, 'te-kuiti', 'Te Kūiti', 'published'),
  (2, 'otorohanga', 'Ōtorohanga', 'published'),
  (3, 'piopio', 'Piopio', 'published'),
  (4, 'taumarunui', 'Taumarunui', 'published');

-- Remove legacy three-category fixtures and their links before seeding the full taxonomy.
DELETE FROM business_categories
WHERE category_id IN (SELECT id FROM categories WHERE slug IN ('builders', 'electricians', 'plumbers'));
DELETE FROM categories WHERE slug IN ('builders', 'electricians', 'plumbers');

INSERT INTO categories (slug, name, status) VALUES
  ('builders-construction', 'Builders & Construction', 'published'),
  ('plumbing-gas-drainage', 'Plumbing, Gas & Drainage', 'published'),
  ('electrical-solar', 'Electrical & Solar', 'published'),
  ('property-maintenance', 'Property Maintenance & Landscaping', 'published'),
  ('rural-farming', 'Rural, Farming & Vet Services', 'published'),
  ('automotive-mechanical', 'Automotive, Tyres & Mechanical', 'published'),
  ('engineering-fabrication', 'Engineering & Fabrication', 'published'),
  ('transport-hire', 'Transport, Freight & Hire', 'published'),
  ('food-dining', 'Cafés, Restaurants & Takeaways', 'published'),
  ('accommodation', 'Accommodation', 'published'),
  ('tourism-activities', 'Tourism & Activities', 'published'),
  ('retail-shops', 'Retail & Local Shops', 'published'),
  ('health-medical', 'Health, Medical & Dental', 'published'),
  ('hair-beauty-fitness', 'Hair, Beauty & Fitness', 'published'),
  ('professional-services', 'Professional, Legal & Property', 'published')
ON CONFLICT(slug) DO UPDATE SET
  name = excluded.name,
  status = excluded.status,
  parent_id = NULL;

INSERT INTO categories (slug, name, parent_id, status) VALUES
  -- Builders & Construction
  ('house-builders', 'House Builders', (SELECT id FROM categories WHERE slug = 'builders-construction'), 'published'),
  ('renovations', 'Renovations', (SELECT id FROM categories WHERE slug = 'builders-construction'), 'published'),
  ('roofing', 'Roofing', (SELECT id FROM categories WHERE slug = 'builders-construction'), 'published'),
  ('concreting', 'Concreting', (SELECT id FROM categories WHERE slug = 'builders-construction'), 'published'),
  ('scaffolding', 'Scaffolding', (SELECT id FROM categories WHERE slug = 'builders-construction'), 'published'),
  ('joinery', 'Joinery', (SELECT id FROM categories WHERE slug = 'builders-construction'), 'published'),
  ('kitchens', 'Kitchens', (SELECT id FROM categories WHERE slug = 'builders-construction'), 'published'),
  ('architectural-design', 'Architectural Design', (SELECT id FROM categories WHERE slug = 'builders-construction'), 'published'),
  ('building-supplies', 'Building Supplies', (SELECT id FROM categories WHERE slug = 'builders-construction'), 'published'),
  -- Plumbing, Gas & Drainage
  ('plumbers', 'Plumbers', (SELECT id FROM categories WHERE slug = 'plumbing-gas-drainage'), 'published'),
  ('gasfitters', 'Gasfitters', (SELECT id FROM categories WHERE slug = 'plumbing-gas-drainage'), 'published'),
  ('drainlayers', 'Drainlayers', (SELECT id FROM categories WHERE slug = 'plumbing-gas-drainage'), 'published'),
  ('earthworks-drainage', 'Earthworks Drainage', (SELECT id FROM categories WHERE slug = 'plumbing-gas-drainage'), 'published'),
  ('refrigeration', 'Refrigeration', (SELECT id FROM categories WHERE slug = 'plumbing-gas-drainage'), 'published'),
  ('heat-pump-servicing', 'Heat Pump Servicing', (SELECT id FROM categories WHERE slug = 'plumbing-gas-drainage'), 'published'),
  -- Electrical & Solar
  ('electricians', 'Electricians', (SELECT id FROM categories WHERE slug = 'electrical-solar'), 'published'),
  ('farm-electrical', 'Farm Electrical', (SELECT id FROM categories WHERE slug = 'electrical-solar'), 'published'),
  ('solar-installation', 'Solar Installation', (SELECT id FROM categories WHERE slug = 'electrical-solar'), 'published'),
  ('security-alarms', 'Security & Alarms', (SELECT id FROM categories WHERE slug = 'electrical-solar'), 'published'),
  -- Property Maintenance & Landscaping
  ('painters', 'Painters', (SELECT id FROM categories WHERE slug = 'property-maintenance'), 'published'),
  ('glaziers', 'Glaziers', (SELECT id FROM categories WHERE slug = 'property-maintenance'), 'published'),
  ('flooring', 'Flooring', (SELECT id FROM categories WHERE slug = 'property-maintenance'), 'published'),
  ('house-washing', 'House Washing', (SELECT id FROM categories WHERE slug = 'property-maintenance'), 'published'),
  ('cleaners', 'Cleaners', (SELECT id FROM categories WHERE slug = 'property-maintenance'), 'published'),
  ('lawn-mowing', 'Lawn Mowing', (SELECT id FROM categories WHERE slug = 'property-maintenance'), 'published'),
  ('arborists', 'Arborists', (SELECT id FROM categories WHERE slug = 'property-maintenance'), 'published'),
  ('handymen', 'Handymen', (SELECT id FROM categories WHERE slug = 'property-maintenance'), 'published'),
  ('garden-care', 'Garden Care', (SELECT id FROM categories WHERE slug = 'property-maintenance'), 'published'),
  -- Rural, Farming & Vet Services
  ('agricultural-contractors', 'Agricultural Contractors', (SELECT id FROM categories WHERE slug = 'rural-farming'), 'published'),
  ('shearing', 'Shearing', (SELECT id FROM categories WHERE slug = 'rural-farming'), 'published'),
  ('rural-fencing', 'Rural Fencing', (SELECT id FROM categories WHERE slug = 'rural-farming'), 'published'),
  ('fertiliser-spreading', 'Fertiliser & Spreading', (SELECT id FROM categories WHERE slug = 'rural-farming'), 'published'),
  ('farm-consultants', 'Farm Consultants', (SELECT id FROM categories WHERE slug = 'rural-farming'), 'published'),
  ('rural-supply-stores', 'Rural Supply Stores', (SELECT id FROM categories WHERE slug = 'rural-farming'), 'published'),
  ('farm-vets', 'Farm Vets', (SELECT id FROM categories WHERE slug = 'rural-farming'), 'published'),
  ('companion-vets', 'Companion Vets', (SELECT id FROM categories WHERE slug = 'rural-farming'), 'published'),
  -- Automotive, Tyres & Mechanical
  ('mechanics', 'Mechanics', (SELECT id FROM categories WHERE slug = 'automotive-mechanical'), 'published'),
  ('diesel-mechanics', 'Diesel Mechanics', (SELECT id FROM categories WHERE slug = 'automotive-mechanical'), 'published'),
  ('farm-mechanics', 'Farm Mechanics', (SELECT id FROM categories WHERE slug = 'automotive-mechanical'), 'published'),
  ('tyre-shops', 'Tyre Shops', (SELECT id FROM categories WHERE slug = 'automotive-mechanical'), 'published'),
  ('auto-electricians', 'Auto Electricians', (SELECT id FROM categories WHERE slug = 'automotive-mechanical'), 'published'),
  ('collision-repairs', 'Collision Repairs', (SELECT id FROM categories WHERE slug = 'automotive-mechanical'), 'published'),
  ('car-dealers', 'Car Dealers', (SELECT id FROM categories WHERE slug = 'automotive-mechanical'), 'published'),
  ('towing', 'Towing', (SELECT id FROM categories WHERE slug = 'automotive-mechanical'), 'published'),
  ('small-engines-marine', 'Small Engines & Marine', (SELECT id FROM categories WHERE slug = 'automotive-mechanical'), 'published'),
  -- Engineering & Fabrication
  ('general-engineering', 'General Engineering', (SELECT id FROM categories WHERE slug = 'engineering-fabrication'), 'published'),
  ('welding', 'Welding', (SELECT id FROM categories WHERE slug = 'engineering-fabrication'), 'published'),
  ('hydraulic-repairs', 'Hydraulic Repairs', (SELECT id FROM categories WHERE slug = 'engineering-fabrication'), 'published'),
  ('plastic-welding', 'Plastic Welding', (SELECT id FROM categories WHERE slug = 'engineering-fabrication'), 'published'),
  ('civil-engineering', 'Civil Engineering', (SELECT id FROM categories WHERE slug = 'engineering-fabrication'), 'published'),
  ('structural-engineering', 'Structural Engineering', (SELECT id FROM categories WHERE slug = 'engineering-fabrication'), 'published'),
  -- Transport, Freight & Hire
  ('livestock-cartage', 'Livestock Cartage', (SELECT id FROM categories WHERE slug = 'transport-hire'), 'published'),
  ('bulk-haulage', 'Bulk Haulage', (SELECT id FROM categories WHERE slug = 'transport-hire'), 'published'),
  ('general-freight', 'General Freight', (SELECT id FROM categories WHERE slug = 'transport-hire'), 'published'),
  ('rural-couriers', 'Rural Couriers', (SELECT id FROM categories WHERE slug = 'transport-hire'), 'published'),
  ('self-storage', 'Self Storage', (SELECT id FROM categories WHERE slug = 'transport-hire'), 'published'),
  ('building-hire', 'Building Hire', (SELECT id FROM categories WHERE slug = 'transport-hire'), 'published'),
  ('equipment-hire', 'Equipment Hire', (SELECT id FROM categories WHERE slug = 'transport-hire'), 'published'),
  -- Cafés, Restaurants & Takeaways
  ('cafes', 'Cafés', (SELECT id FROM categories WHERE slug = 'food-dining'), 'published'),
  ('pubs', 'Pubs', (SELECT id FROM categories WHERE slug = 'food-dining'), 'published'),
  ('restaurants', 'Restaurants', (SELECT id FROM categories WHERE slug = 'food-dining'), 'published'),
  ('bakeries', 'Bakeries', (SELECT id FROM categories WHERE slug = 'food-dining'), 'published'),
  ('takeaways', 'Takeaways', (SELECT id FROM categories WHERE slug = 'food-dining'), 'published'),
  ('mobile-coffee-catering', 'Mobile Coffee & Catering', (SELECT id FROM categories WHERE slug = 'food-dining'), 'published'),
  -- Accommodation
  ('motels', 'Motels', (SELECT id FROM categories WHERE slug = 'accommodation'), 'published'),
  ('motor-inns', 'Motor Inns', (SELECT id FROM categories WHERE slug = 'accommodation'), 'published'),
  ('lodges', 'Lodges', (SELECT id FROM categories WHERE slug = 'accommodation'), 'published'),
  ('holiday-parks', 'Holiday Parks', (SELECT id FROM categories WHERE slug = 'accommodation'), 'published'),
  ('bed-and-breakfasts', 'Bed & Breakfasts', (SELECT id FROM categories WHERE slug = 'accommodation'), 'published'),
  ('farmstays', 'Farmstays', (SELECT id FROM categories WHERE slug = 'accommodation'), 'published'),
  ('backpackers', 'Backpackers', (SELECT id FROM categories WHERE slug = 'accommodation'), 'published'),
  -- Tourism & Activities
  ('caves', 'Caves', (SELECT id FROM categories WHERE slug = 'tourism-activities'), 'published'),
  ('guided-tours', 'Guided Tours', (SELECT id FROM categories WHERE slug = 'tourism-activities'), 'published'),
  ('cycle-hire', 'Cycle Hire', (SELECT id FROM categories WHERE slug = 'tourism-activities'), 'published'),
  ('canoe-adventures', 'Canoe Adventures', (SELECT id FROM categories WHERE slug = 'tourism-activities'), 'published'),
  ('wildlife-parks', 'Wildlife Parks', (SELECT id FROM categories WHERE slug = 'tourism-activities'), 'published'),
  ('hunting-fishing-guides', 'Hunting & Fishing Guides', (SELECT id FROM categories WHERE slug = 'tourism-activities'), 'published'),
  ('museums-galleries', 'Museums & Galleries', (SELECT id FROM categories WHERE slug = 'tourism-activities'), 'published'),
  -- Retail & Local Shops
  ('supermarkets', 'Supermarkets', (SELECT id FROM categories WHERE slug = 'retail-shops'), 'published'),
  ('dairies', 'Dairies', (SELECT id FROM categories WHERE slug = 'retail-shops'), 'published'),
  ('hardware', 'Hardware', (SELECT id FROM categories WHERE slug = 'retail-shops'), 'published'),
  ('clothing', 'Clothing', (SELECT id FROM categories WHERE slug = 'retail-shops'), 'published'),
  ('florists', 'Florists', (SELECT id FROM categories WHERE slug = 'retail-shops'), 'published'),
  ('jewellery', 'Jewellery', (SELECT id FROM categories WHERE slug = 'retail-shops'), 'published'),
  ('gift-shops', 'Gift Shops', (SELECT id FROM categories WHERE slug = 'retail-shops'), 'published'),
  ('appliances', 'Appliances', (SELECT id FROM categories WHERE slug = 'retail-shops'), 'published'),
  ('nurseries', 'Nurseries', (SELECT id FROM categories WHERE slug = 'retail-shops'), 'published'),
  ('butcheries', 'Butcheries', (SELECT id FROM categories WHERE slug = 'retail-shops'), 'published'),
  -- Health, Medical & Dental
  ('gp-clinics', 'GP Clinics', (SELECT id FROM categories WHERE slug = 'health-medical'), 'published'),
  ('dentists', 'Dentists', (SELECT id FROM categories WHERE slug = 'health-medical'), 'published'),
  ('pharmacies', 'Pharmacies', (SELECT id FROM categories WHERE slug = 'health-medical'), 'published'),
  ('optometrists', 'Optometrists', (SELECT id FROM categories WHERE slug = 'health-medical'), 'published'),
  ('physiotherapy', 'Physiotherapy', (SELECT id FROM categories WHERE slug = 'health-medical'), 'published'),
  ('chiropractic', 'Chiropractic', (SELECT id FROM categories WHERE slug = 'health-medical'), 'published'),
  ('aged-care', 'Aged Care', (SELECT id FROM categories WHERE slug = 'health-medical'), 'published'),
  ('community-health', 'Community Health', (SELECT id FROM categories WHERE slug = 'health-medical'), 'published'),
  -- Hair, Beauty & Fitness
  ('hair-salons', 'Hair Salons', (SELECT id FROM categories WHERE slug = 'hair-beauty-fitness'), 'published'),
  ('barbers', 'Barbers', (SELECT id FROM categories WHERE slug = 'hair-beauty-fitness'), 'published'),
  ('skin-beauty-clinics', 'Skin & Beauty Clinics', (SELECT id FROM categories WHERE slug = 'hair-beauty-fitness'), 'published'),
  ('nail-studios', 'Nail Studios', (SELECT id FROM categories WHERE slug = 'hair-beauty-fitness'), 'published'),
  ('gyms', 'Gyms', (SELECT id FROM categories WHERE slug = 'hair-beauty-fitness'), 'published'),
  ('personal-trainers', 'Personal Trainers', (SELECT id FROM categories WHERE slug = 'hair-beauty-fitness'), 'published'),
  ('dance-fitness-studios', 'Dance & Fitness Studios', (SELECT id FROM categories WHERE slug = 'hair-beauty-fitness'), 'published'),
  -- Professional, Legal & Property
  ('accountants', 'Accountants', (SELECT id FROM categories WHERE slug = 'professional-services'), 'published'),
  ('lawyers', 'Lawyers', (SELECT id FROM categories WHERE slug = 'professional-services'), 'published'),
  ('real-estate-agencies', 'Real Estate Agencies', (SELECT id FROM categories WHERE slug = 'professional-services'), 'published'),
  ('property-managers', 'Property Managers', (SELECT id FROM categories WHERE slug = 'professional-services'), 'published'),
  ('valuers', 'Valuers', (SELECT id FROM categories WHERE slug = 'professional-services'), 'published'),
  ('insurance-brokers', 'Insurance Brokers', (SELECT id FROM categories WHERE slug = 'professional-services'), 'published'),
  ('business-consultants', 'Business Consultants', (SELECT id FROM categories WHERE slug = 'professional-services'), 'published'),
  ('it-support', 'IT Support', (SELECT id FROM categories WHERE slug = 'professional-services'), 'published'),
  ('printing-signwriting', 'Printing & Signwriting', (SELECT id FROM categories WHERE slug = 'professional-services'), 'published')
ON CONFLICT(slug) DO UPDATE SET
  name = excluded.name,
  parent_id = excluded.parent_id,
  status = excluded.status;
