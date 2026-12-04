-- =====================================================================================================
-- 05 · "Check where I am": what is within 400 m of Northeastern (Huntington Ave), nearest first?
-- Demonstrates: SPATIAL functions (ST_Distance_Sphere on POINT(longitude, latitude)), an index-friendly
--               bounding box before the exact distance, a derived table. sp_nearby does the same thing.
-- Note: the API never stores or logs a user's location; this point is a fixed demo location.
-- =====================================================================================================
SET @lat = 42.3398, @lng = -71.0892, @radius_m = 400;

SELECT near.business_name,
       near.address,
       ROUND(near.distance_m) AS meters_away
FROM (
  SELECT e.business_name, e.address,
         ST_Distance_Sphere(POINT(@lng, @lat), POINT(e.longitude, e.latitude)) AS distance_m
  FROM ESTABLISHMENT e
  WHERE e.license_status = 'Active'
    -- bounding box: 1 degree of latitude is about 111,320 m; a degree of longitude shrinks by cos(latitude)
    AND e.latitude  BETWEEN @lat - @radius_m / 111320 AND @lat + @radius_m / 111320
    AND e.longitude BETWEEN @lng - @radius_m / (111320 * COS(RADIANS(@lat)))
                        AND @lng + @radius_m / (111320 * COS(RADIANS(@lat)))
) AS near
WHERE near.distance_m <= @radius_m
ORDER BY near.distance_m
LIMIT 20;
