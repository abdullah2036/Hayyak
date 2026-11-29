-- Emails typed on an Arabic keyboard (٧٧ instead of 77, or with invisible direction marks) were saved as typed, and
-- mail servers bounced them. New input is cleaned in src/lib/email.ts; this fixes the guests saved before that.
-- A row is left alone when the cleaned address already exists on the same invitation, so nothing is duplicated.
-- In E'' strings \uXXXX is the character itself; [:space:] covers ordinary spaces, tabs and line breaks.
UPDATE "guests" AS g
SET "email" = n.e
FROM (
	SELECT "id", "invitation_id",
		lower(translate(regexp_replace("email", E'[[:space:]\u00A0\u00AD\u061C\u180E\u2000-\u200F\u2028-\u202F\u205F-\u206F\u3000\uFEFF]', '', 'g'), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹٫۔', '01234567890123456789..')) AS e
	FROM "guests"
	WHERE "email" ~ E'[٠-٩۰-۹٫۔[:space:]\u00A0\u00AD\u061C\u180E\u2000-\u200F\u2028-\u202F\u205F-\u206F\u3000\uFEFF]'
) AS n
WHERE g."id" = n."id"
	AND n.e <> ''
	AND n.e <> g."email"
	AND NOT EXISTS (SELECT 1 FROM "guests" AS o WHERE o."invitation_id" = n."invitation_id" AND o."email" = n.e);
