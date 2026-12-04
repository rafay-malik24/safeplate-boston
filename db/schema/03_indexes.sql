-- =====================================================================================================
-- SafePlate Boston · 03_indexes.sql · secondary indexes, each with the query it serves.
-- (Primary keys, UNIQUE keys and the indexes InnoDB adds for foreign keys come from 01_tables.sql.)
-- =====================================================================================================

-- INSPECTION(license_no, inspected_at) already exists as uq_inspection_license_time: it serves a place's
-- history (sp_establishment_history), "latest result per place" (v_latest_inspection's window) and the trigger.

-- Data-wide time windows: "inspections in the last 12 months", monthly charts, the 24-month risk window.
CREATE INDEX ix_inspection_time ON INSPECTION (inspected_at);

-- Bounding-box prefilter for sp_nearby: a range on latitude narrows the rows before the exact
-- ST_Distance_Sphere check (longitude is checked from the index entry, no table lookup).
CREATE INDEX ix_establishment_lat_lng ON ESTABLISHMENT (latitude, longitude);

-- Name search in sp_search (MATCH ... AGAINST in boolean mode, prefix matching).
CREATE FULLTEXT INDEX ft_establishment_names ON ESTABLISHMENT (business_name, dba_name);

-- Most screens only list active licenses; status first, then the neighborhood / cuisine filters.
CREATE INDEX ix_establishment_status_hood ON ESTABLISHMENT (license_status, neighborhood_id);
CREATE INDEX ix_establishment_cuisine ON ESTABLISHMENT (cuisine_group);
-- Chain comparison (fk index on chain_id exists; this one also covers the active filter).
CREATE INDEX ix_establishment_chain_status ON ESTABLISHMENT (chain_id, license_status);

-- Violation counts per inspection (timeline, risk score). fk_iv_inspection already gives (inspection_id);
-- this composite covers the join and the status check without reading the row.
CREATE INDEX ix_iv_inspection_code_status ON INSPECTION_VIOLATION (inspection_id, violation_code, status);
-- "Most common violations" and the violation-type filter start from the code.
CREATE INDEX ix_iv_code ON INSPECTION_VIOLATION (violation_code);

-- Violation-type filter: codes in one category.
CREATE INDEX ix_violation_type_category ON VIOLATION_TYPE (category, severity);

-- Alerts inbox (newest first) and the unread badge for one user.
CREATE INDEX ix_alert_user_read_time ON ALERT (user_id, is_read, created_at);

-- The trigger's fan-out: every follower of one license. (The PK starts with user_id, so it can't serve this.)
CREATE INDEX ix_follow_license ON FOLLOW (license_no);

-- Reviews for one place, newest first; reviews-vs-inspections groups by license.
CREATE INDEX ix_review_license_time ON REVIEW (license_no, created_at);

-- Sign out everywhere (by user) and the expired-session sweep (by expiry).
CREATE INDEX ix_session_user ON USER_SESSION (user_id);
CREATE INDEX ix_session_expires ON USER_SESSION (expires_at);
