-- CRM follow-up sequences: scheduled messages ('fuq' rows) belong to the clients area, like chats and follow-ups.
create or replace function public.studio_area(k text) returns text
language sql immutable as $$
  select case
    when k in ('client','followup','date','review','quest','contract','lform','waconv','fuq') then 'clients'
    when k in ('booking','appt','venue') then 'bookings'
    when k = 'job' then 'jobs'
    when k in ('payment','expense','refund','paylink','gift','coupon') then 'money'
    when k in ('rate','mini') then 'rates'
    when k in ('equipment','maint','checkout','move') then 'gear'
    when k = 'card' then 'cards'
    when k in ('gallery','order','vr','drop','album','pf','visitor') then 'gallery'
    when k in ('spost','kit','campaign') then 'marketing'
    else null end
$$;
