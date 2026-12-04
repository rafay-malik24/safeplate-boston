-- =====================================================================================================
-- 04 · How do the branches of one chain compare? (here: the chain with the most active locations)
-- Demonstrates: a scalar subquery to pick the chain, a stored FUNCTION in the select list (fn_risk_score,
--               SafePlate's risk estimate), LEFT JOIN LATERAL for each branch's latest result.
-- =====================================================================================================
SELECT e.business_name,
       e.address,
       n.name                                 AS neighborhood,
       fn_risk_score(e.license_no)          AS risk_score,      -- 0-100, lower is better
       latest.result_label                    AS latest_result,
       DATE(latest.inspected_at)              AS inspected_on
FROM ESTABLISHMENT e
LEFT JOIN NEIGHBORHOOD n ON n.neighborhood_id = e.neighborhood_id
LEFT JOIN LATERAL (
  SELECT i.inspected_at, rt.description AS result_label
  FROM INSPECTION i
  JOIN RESULT_TYPE rt ON rt.result_code = i.result_code
  WHERE i.license_no = e.license_no AND rt.category <> 'other'
  ORDER BY i.inspected_at DESC
  LIMIT 1
) AS latest ON TRUE
WHERE e.license_status = 'Active'
  AND e.chain_id = (SELECT chain_id FROM v_chain_locations ORDER BY location_count DESC, chain_name LIMIT 1)
ORDER BY risk_score IS NULL, risk_score, e.address
LIMIT 20;
