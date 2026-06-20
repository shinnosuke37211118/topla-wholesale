-- ============================================================
-- Migration 002: profile extensions + orders status update
-- Run this in the Supabase SQL Editor if tables already exist
-- ============================================================

-- Add new columns to profiles
alter table public.profiles
  add column if not exists email        text,
  add column if not exists postal_code  text,
  add column if not exists address      text,
  add column if not exists phone        text,
  add column if not exists website_url  text;

-- Update orders status to include stock_confirmed
alter table public.orders
  drop constraint if exists orders_status_check;

alter table public.orders
  add constraint orders_status_check
    check (status in ('pending', 'stock_confirmed', 'paid', 'shipped'));
