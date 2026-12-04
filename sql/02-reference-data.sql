INSERT INTO public.property_type (property_type_id, property_type_name, capture_profile, energy_star_eligible) OVERRIDING SYSTEM VALUE VALUES
	(1, 'community center / social meeting hall', 'standard', true),
	(2, 'courthouse', 'standard', true),
	(4, 'mailing center / post office', 'standard', true),
	(5, 'police station', 'standard', true),
	(6, 'prison /incarceration', 'standard', true),
	(7, 'tranportation terminal / station', 'standard', true),
	(8, 'other - public services', 'standard', true),
	(3, 'fire station', 'standard', true);


INSERT INTO public.unit (unit_id, unit_name, conversion_value, base_unit_id) OVERRIDING SYSTEM VALUE VALUES
	(1, 'kWh', NULL, NULL),
	(2, 'MWh', 1000, 1),
	(3, 'GWh', 1000000, 1),
    (4, 'therms', 29.307107, 1);