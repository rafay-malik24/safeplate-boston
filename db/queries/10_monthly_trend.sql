-- =====================================================================================================
-- 10 · Month by month: inspections, fail rate, and a 3-month rolling fail rate (last 18 months).
-- Demonstrates: GROUP BY month, a window frame (AVG(...) OVER (ORDER BY month ROWS BETWEEN 2 PRECEDING
--               AND CURRENT ROW)) for a rolling average, a derived table.
-- =====================================================================================================
SELECT m.month,
       m.inspections,
       m.fail_rate_pct,
       ROUND(AVG(m.fail_rate_pct) OVER (ORDER BY m.month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 1)
         AS rolling_3mo_fail_rate_pct
FROM (
  SELECT DATE_FORMAT(i.inspected_at, '%Y-%m') AS month,
         COUNT(*) AS inspections,
         ROUND(100 * SUM(rt.category IN ('fail', 'closed')) / COUNT(*), 1) AS fail_rate_pct
  FROM INSPECTION i
  JOIN RESULT_TYPE rt ON rt.result_code = i.result_code
  CROSS JOIN v_as_of a
  WHERE i.inspected_at > a.as_of - INTERVAL 18 MONTH
    AND rt.category <> 'other'
  GROUP BY month
) AS m
ORDER BY m.month
LIMIT 20;
