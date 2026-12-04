-- =====================================================================================================
-- 08 · Do well-reviewed places also do well at inspections? Average SafePlate review next to the risk
--      estimate and the latest City result (places with 1+ reviews; sp_reviews_vs_inspections uses 3+).
-- Demonstrates: aggregation in a derived table (AVG, COUNT), joining it to a view, CASE bucketing.
-- (REVIEW rows come from app users, so this returns rows once people have posted reviews.)
-- =====================================================================================================
SELECT c.business_name,
       rv.review_count,
       rv.average_rating,
       c.risk_score,
       c.latest_label AS latest_result,
       CASE
         WHEN rv.average_rating >= 4 AND c.latest_category IN ('fail', 'closed') THEN 'Loved, but the latest inspection failed'
         WHEN rv.average_rating < 3 AND c.latest_category = 'pass' THEN 'Low reviews, but passed'
         ELSE 'Reviews and results agree'
       END AS reading
FROM (
  SELECT license_no, COUNT(*) AS review_count, ROUND(AVG(rating), 2) AS average_rating
  FROM REVIEW
  GROUP BY license_no
) AS rv
JOIN v_establishment_card c ON c.license_no = rv.license_no
ORDER BY rv.review_count DESC
LIMIT 20;
