CREATE SCHEMA private;


CREATE TYPE public.app_role AS ENUM (
    'admin',
    'property_manager',
    'analyzer'
);


CREATE TYPE public.capture_profile AS ENUM (
    'standard',
    'extended'
);


CREATE TABLE public.unit (
                             unit_id integer NOT NULL,
                             unit_name character varying(100) NOT NULL,
                             conversion_value numeric,
                             base_unit_id integer,
                             CONSTRAINT unit_not_own_base CHECK (((base_unit_id IS NULL) OR (base_unit_id <> unit_id)))
);


ALTER TABLE public.unit ALTER COLUMN unit_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.unit_unit_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


CREATE TABLE public.property (
                                 property_id integer NOT NULL,
                                 property_name character varying(255) NOT NULL,
                                 address_line1 character varying(255) NOT NULL,
                                 address_line2 character varying(255),
                                 city character varying(100) NOT NULL,
                                 state_province character varying(100) NOT NULL,
                                 postal_code character varying(20) NOT NULL,
                                 irrigated_area numeric,
                                 year_built integer NOT NULL,
                                 occupancy_percent numeric(5,2) NOT NULL,
                                 number_of_buildings integer NOT NULL,
                                 CONSTRAINT property_buildings_nonneg CHECK ((number_of_buildings >= 0)),
                                 CONSTRAINT property_irrigated_nonneg CHECK (((irrigated_area IS NULL) OR (irrigated_area >= (0)::numeric))),
                                 CONSTRAINT property_occupancy_range CHECK (((occupancy_percent >= (0)::numeric) AND (occupancy_percent <= (100)::numeric))),
                                 CONSTRAINT property_year_built_range CHECK (((year_built >= 1600) AND (year_built <= 2200)))
);


ALTER TABLE public.property ALTER COLUMN property_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.property_property_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


CREATE TABLE public.property_type (
                                      property_type_id integer NOT NULL,
                                      property_type_name character varying(255) NOT NULL,
                                      capture_profile public.capture_profile NOT NULL,
                                      energy_star_eligible boolean DEFAULT true NOT NULL
);


ALTER TABLE public.property_type ALTER COLUMN property_type_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.property_type_property_type_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


CREATE TABLE public.user_profile (
                                     user_id uuid NOT NULL,
                                     email text,
                                     role public.app_role DEFAULT 'analyzer'::public.app_role NOT NULL,
                                     created_at timestamp with time zone DEFAULT now() NOT NULL
);


CREATE TABLE public.property_assignment (
                                            user_id uuid NOT NULL,
                                            property_id integer NOT NULL
);


CREATE TABLE public.meter (
                              meter_id integer NOT NULL,
                              property_id integer NOT NULL,
                              meter_name character varying(255) NOT NULL,
                              meter_type character varying(100),
                              default_unit integer NOT NULL,
                              active_date date NOT NULL,
                              inactive_date date,
                              CONSTRAINT meter_dates_valid CHECK (((inactive_date IS NULL) OR (inactive_date >= active_date)))
);


ALTER TABLE public.meter ALTER COLUMN meter_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.meter_meter_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


CREATE TABLE public.meter_reading (
                                      meter_reading_id integer NOT NULL,
                                      meter_id integer NOT NULL,
                                      start_date date NOT NULL,
                                      end_date date,
                                      usage_quantity numeric NOT NULL,
                                      unit integer NOT NULL,
                                      cost numeric(14,2),
                                      CONSTRAINT meter_reading_cost_nonneg CHECK (((cost IS NULL) OR (cost >= (0)::numeric))),
                                      CONSTRAINT meter_reading_dates_valid CHECK (((end_date IS NULL) OR (end_date >= start_date))),
                                      CONSTRAINT meter_reading_usage_nonneg CHECK ((usage_quantity >= (0)::numeric))
);


ALTER TABLE public.meter_reading ALTER COLUMN meter_reading_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.meter_reading_meter_reading_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


CREATE TABLE public.property_use (
                                     property_use_id integer NOT NULL,
                                     property_id integer NOT NULL,
                                     property_type_id integer NOT NULL,
                                     gross_floor_area numeric NOT NULL,
                                     weekly_operating_hours numeric,
                                     workers_on_main_shift integer,
                                     number_of_computers integer,
                                     percent_heated numeric(5,2),
                                     percent_cooled numeric(5,2),
                                     CONSTRAINT property_use_computers_nonneg CHECK (((number_of_computers IS NULL) OR (number_of_computers >= 0))),
                                     CONSTRAINT property_use_cooled_range CHECK (((percent_cooled IS NULL) OR ((percent_cooled >= (0)::numeric) AND (percent_cooled <= (100)::numeric)))),
                                     CONSTRAINT property_use_floor_area_nonneg CHECK ((gross_floor_area >= (0)::numeric)),
                                     CONSTRAINT property_use_heated_range CHECK (((percent_heated IS NULL) OR ((percent_heated >= (0)::numeric) AND (percent_heated <= (100)::numeric)))),
                                     CONSTRAINT property_use_hours_range CHECK (((weekly_operating_hours IS NULL) OR ((weekly_operating_hours >= (0)::numeric) AND (weekly_operating_hours <= (168)::numeric)))),
                                     CONSTRAINT property_use_workers_nonneg CHECK (((workers_on_main_shift IS NULL) OR (workers_on_main_shift >= 0)))
);


ALTER TABLE public.property_use ALTER COLUMN property_use_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.property_use_property_use_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


ALTER TABLE ONLY public.unit
    ADD CONSTRAINT unit_pkey PRIMARY KEY (unit_id);


ALTER TABLE ONLY public.property
    ADD CONSTRAINT property_pkey PRIMARY KEY (property_id);


ALTER TABLE ONLY public.property_type
    ADD CONSTRAINT property_type_pkey PRIMARY KEY (property_type_id);


ALTER TABLE ONLY public.user_profile
    ADD CONSTRAINT user_profile_pkey PRIMARY KEY (user_id);


ALTER TABLE ONLY public.property_assignment
    ADD CONSTRAINT property_assignment_pkey PRIMARY KEY (user_id, property_id);


ALTER TABLE ONLY public.meter
    ADD CONSTRAINT meter_pkey PRIMARY KEY (meter_id);


ALTER TABLE ONLY public.meter_reading
    ADD CONSTRAINT meter_reading_pkey PRIMARY KEY (meter_reading_id);


ALTER TABLE ONLY public.property_use
    ADD CONSTRAINT property_use_pkey PRIMARY KEY (property_use_id);


ALTER TABLE ONLY public.unit
    ADD CONSTRAINT unit_base_unit_id_fkey FOREIGN KEY (base_unit_id) REFERENCES public.unit(unit_id) ON DELETE RESTRICT;


ALTER TABLE ONLY public.user_profile
    ADD CONSTRAINT user_profile_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


ALTER TABLE ONLY public.property_assignment
    ADD CONSTRAINT property_assignment_property_id_fkey FOREIGN KEY (property_id) REFERENCES public.property(property_id) ON DELETE CASCADE;


ALTER TABLE ONLY public.property_assignment
    ADD CONSTRAINT property_assignment_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.user_profile(user_id) ON DELETE CASCADE;


ALTER TABLE ONLY public.meter
    ADD CONSTRAINT meter_default_unit_fkey FOREIGN KEY (default_unit) REFERENCES public.unit(unit_id) ON DELETE RESTRICT;


ALTER TABLE ONLY public.meter
    ADD CONSTRAINT meter_property_id_fkey FOREIGN KEY (property_id) REFERENCES public.property(property_id) ON DELETE CASCADE;


ALTER TABLE ONLY public.meter_reading
    ADD CONSTRAINT meter_reading_meter_id_fkey FOREIGN KEY (meter_id) REFERENCES public.meter(meter_id) ON DELETE CASCADE;


ALTER TABLE ONLY public.meter_reading
    ADD CONSTRAINT meter_reading_unit_fkey FOREIGN KEY (unit) REFERENCES public.unit(unit_id) ON DELETE RESTRICT;


ALTER TABLE ONLY public.property_use
    ADD CONSTRAINT property_use_property_id_fkey FOREIGN KEY (property_id) REFERENCES public.property(property_id) ON DELETE CASCADE;


ALTER TABLE ONLY public.property_use
    ADD CONSTRAINT property_use_property_type_id_fkey FOREIGN KEY (property_type_id) REFERENCES public.property_type(property_type_id) ON DELETE RESTRICT;


CREATE INDEX idx_unit_base_unit_id ON public.unit USING btree (base_unit_id);


CREATE INDEX idx_property_assignment_property_id ON public.property_assignment USING btree (property_id);


CREATE INDEX idx_meter_default_unit ON public.meter USING btree (default_unit);


CREATE INDEX idx_meter_property_id ON public.meter USING btree (property_id);


CREATE INDEX idx_meter_reading_dates ON public.meter_reading USING btree (meter_id, start_date, end_date);


CREATE INDEX idx_meter_reading_meter_id ON public.meter_reading USING btree (meter_id);


CREATE INDEX idx_meter_reading_unit ON public.meter_reading USING btree (unit);


CREATE INDEX idx_property_use_property_id ON public.property_use USING btree (property_id);


CREATE INDEX idx_property_use_property_type_id ON public.property_use USING btree (property_type_id);


CREATE FUNCTION private.current_app_role() RETURNS public.app_role
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
select role from public.user_profile where user_id = (select auth.uid())
    $$;


CREATE FUNCTION private.is_admin() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
select coalesce(private.current_app_role() = 'admin', false)
           $$;


CREATE FUNCTION private.can_edit_property(p_property_id integer) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
select private.is_admin()
           or (
           private.current_app_role() = 'property_manager'
               and exists (
               select 1 from public.property_assignment pa
               where pa.user_id = (select auth.uid())
                 and pa.property_id = p_property_id
           )
           )
           $$;


CREATE FUNCTION private.can_read_property(p_property_id integer) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
select private.is_admin()
           or exists (
        select 1 from public.property_assignment pa
        where pa.user_id = (select auth.uid())
          and pa.property_id = p_property_id
    )
           $$;


CREATE FUNCTION private.meter_property_id(p_meter_id integer) RETURNS integer
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
select property_id from public.meter where meter_id = p_meter_id
    $$;


CREATE FUNCTION public.is_admin() RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth'
    AS $$
BEGIN
RETURN EXISTS (
    SELECT 1
    FROM public.user_profile
    WHERE user_id = auth.uid()
      AND role = 'admin'
);
END;
$$;


CREATE FUNCTION public.autofill_meter_reading_unit() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
    if new.unit is null then
select default_unit into new.unit
from public.meter
where meter_id = new.meter_id;
end if;
return new;
end;
$$;


CREATE FUNCTION public.enforce_extended_profile_fields() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
declare
v_profile public.capture_profile;
begin
    if new.percent_heated is not null or new.percent_cooled is not null then
select capture_profile into v_profile
from public.property_type
where property_type_id = new.property_type_id;

if v_profile is distinct from 'extended' then
            raise exception
                'percent_heated and percent_cooled are only allowed for property types with the extended capture profile';
end if;
end if;
return new;
end;
$$;


CREATE FUNCTION public.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
insert into public.user_profile (user_id, email)
values (new.id, new.email);
return new;
end;
$$;


CREATE TRIGGER trg_meter_reading_autofill_unit BEFORE INSERT ON public.meter_reading FOR EACH ROW EXECUTE FUNCTION public.autofill_meter_reading_unit();


CREATE TRIGGER trg_property_use_extended_fields BEFORE INSERT OR UPDATE ON public.property_use FOR EACH ROW EXECUTE FUNCTION public.enforce_extended_profile_fields();


CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


ALTER TABLE public.unit ENABLE ROW LEVEL SECURITY;


ALTER TABLE public.property ENABLE ROW LEVEL SECURITY;


ALTER TABLE public.property_type ENABLE ROW LEVEL SECURITY;


ALTER TABLE public.user_profile ENABLE ROW LEVEL SECURITY;


ALTER TABLE public.property_assignment ENABLE ROW LEVEL SECURITY;


ALTER TABLE public.meter ENABLE ROW LEVEL SECURITY;


ALTER TABLE public.meter_reading ENABLE ROW LEVEL SECURITY;


ALTER TABLE public.property_use ENABLE ROW LEVEL SECURITY;


CREATE POLICY unit_select ON public.unit FOR SELECT TO authenticated USING (true);


CREATE POLICY unit_insert_admin ON public.unit FOR INSERT TO authenticated WITH CHECK (private.is_admin());


CREATE POLICY unit_update_admin ON public.unit FOR UPDATE TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());


CREATE POLICY unit_delete_admin ON public.unit FOR DELETE TO authenticated USING (private.is_admin());


CREATE POLICY "Admins have full access to properties" ON public.property TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());


CREATE POLICY "Authenticated users can view property list" ON public.property FOR SELECT TO authenticated USING (true);


CREATE POLICY property_select ON public.property FOR SELECT TO authenticated USING (private.can_read_property(property_id));


CREATE POLICY property_insert_admin ON public.property FOR INSERT TO authenticated WITH CHECK (private.is_admin());


CREATE POLICY property_update ON public.property FOR UPDATE TO authenticated USING (private.can_edit_property(property_id)) WITH CHECK (private.can_edit_property(property_id));


CREATE POLICY property_delete_admin ON public.property FOR DELETE TO authenticated USING (private.is_admin());


CREATE POLICY property_type_select ON public.property_type FOR SELECT TO authenticated USING (true);


CREATE POLICY property_type_insert_admin ON public.property_type FOR INSERT TO authenticated WITH CHECK (private.is_admin());


CREATE POLICY property_type_update_admin ON public.property_type FOR UPDATE TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());


CREATE POLICY property_type_delete_admin ON public.property_type FOR DELETE TO authenticated USING (private.is_admin());


CREATE POLICY user_profile_admin_all ON public.user_profile TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());


CREATE POLICY user_profile_select_own ON public.user_profile FOR SELECT TO authenticated USING ((auth.uid() = user_id));


CREATE POLICY user_profile_update_own ON public.user_profile FOR UPDATE TO authenticated USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));


CREATE POLICY "Admins have full access to property assignments" ON public.property_assignment TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());


CREATE POLICY "Users can view their own property assignments" ON public.property_assignment FOR SELECT TO authenticated USING ((auth.uid() = user_id));


CREATE POLICY assignment_select ON public.property_assignment FOR SELECT TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR private.is_admin()));


CREATE POLICY assignment_insert_admin ON public.property_assignment FOR INSERT TO authenticated WITH CHECK (private.is_admin());


CREATE POLICY assignment_update_admin ON public.property_assignment FOR UPDATE TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());


CREATE POLICY assignment_delete_admin ON public.property_assignment FOR DELETE TO authenticated USING (private.is_admin());


CREATE POLICY meter_select ON public.meter FOR SELECT TO authenticated USING (private.can_read_property(property_id));


CREATE POLICY meter_insert ON public.meter FOR INSERT TO authenticated WITH CHECK (private.can_edit_property(property_id));


CREATE POLICY meter_update ON public.meter FOR UPDATE TO authenticated USING (private.can_edit_property(property_id)) WITH CHECK (private.can_edit_property(property_id));


CREATE POLICY meter_delete ON public.meter FOR DELETE TO authenticated USING (private.can_edit_property(property_id));


CREATE POLICY meter_reading_select ON public.meter_reading FOR SELECT TO authenticated USING (private.can_read_property(private.meter_property_id(meter_id)));


CREATE POLICY meter_reading_insert ON public.meter_reading FOR INSERT TO authenticated WITH CHECK (private.can_edit_property(private.meter_property_id(meter_id)));


CREATE POLICY meter_reading_update ON public.meter_reading FOR UPDATE TO authenticated USING (private.can_edit_property(private.meter_property_id(meter_id))) WITH CHECK (private.can_edit_property(private.meter_property_id(meter_id)));


CREATE POLICY meter_reading_delete ON public.meter_reading FOR DELETE TO authenticated USING (private.can_edit_property(private.meter_property_id(meter_id)));


CREATE POLICY property_use_select ON public.property_use FOR SELECT TO authenticated USING (private.can_read_property(property_id));


CREATE POLICY property_use_insert ON public.property_use FOR INSERT TO authenticated WITH CHECK (private.can_edit_property(property_id));


CREATE POLICY property_use_update ON public.property_use FOR UPDATE TO authenticated USING (private.can_edit_property(property_id)) WITH CHECK (private.can_edit_property(property_id));


CREATE POLICY property_use_delete ON public.property_use FOR DELETE TO authenticated USING (private.can_edit_property(property_id));
