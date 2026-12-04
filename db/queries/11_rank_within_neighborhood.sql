-- =====================================================================================================
-- 11 · The 20 lowest-risk active places in the South End, ranked, with each one's percentile in its area.
-- Demonstrates: RANK() and PERCENT_RANK() window functions over a stored-function result.
-- =====================================================================================================
SELECT ranked.business_name,
       ranked.risk_score,
       ranked.risk_rank,
       ROUND(100 * ranked.pct, 0) AS percentile
FROM (
  SELECT s.business_name, s.risk_score,
         RANK()         OVER (ORDER BY s.risk_score) AS risk_rank,
         PERCENT_RANK() OVER (ORDER BY s.risk_score) AS pct
  FROM (
    SELECT e.business_name, fn_risk_score(e.license_no) AS risk_score
    FROM ESTABLISHMENT e
    JOIN NEIGHBORHOOD n ON n.neighborhood_id = e.neighborhood_id
    WHERE n.name = 'South End' AND e.license_status = 'Active'
  ) AS s
  WHERE s.risk_score IS NOT NULL
) AS ranked
ORDER BY ranked.risk_rank, ranked.business_name
LIMIT 20;
