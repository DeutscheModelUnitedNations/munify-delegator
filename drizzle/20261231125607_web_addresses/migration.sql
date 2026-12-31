-- Web addresses are http(s) links from now on (`webAddressSchema`). Stored ones without a scheme
-- (`mun-sh.de`) get `https://`, those that would run code in the page are removed. Other text stays
-- for the team to correct; the app does not link it.
UPDATE "conference" SET "website" = 'https://' || btrim("website") WHERE btrim("website") ~ '^[[:alnum:]-]+([.][[:alnum:]-]+)+(:[0-9]+)?([/?#].*)?$';--> statement-breakpoint
UPDATE "conference" SET "website" = NULL WHERE regexp_replace("website", '[[:cntrl:][:space:]]', '', 'g') ~* '^(javascript|vbscript|data|file|blob):';--> statement-breakpoint
UPDATE "conference" SET "link_to_preparation_guide" = 'https://' || btrim("link_to_preparation_guide") WHERE btrim("link_to_preparation_guide") ~ '^[[:alnum:]-]+([.][[:alnum:]-]+)+(:[0-9]+)?([/?#].*)?$';--> statement-breakpoint
UPDATE "conference" SET "link_to_preparation_guide" = NULL WHERE regexp_replace("link_to_preparation_guide", '[[:cntrl:][:space:]]', '', 'g') ~* '^(javascript|vbscript|data|file|blob):';--> statement-breakpoint
UPDATE "conference" SET "link_to_team_wiki" = 'https://' || btrim("link_to_team_wiki") WHERE btrim("link_to_team_wiki") ~ '^[[:alnum:]-]+([.][[:alnum:]-]+)+(:[0-9]+)?([/?#].*)?$';--> statement-breakpoint
UPDATE "conference" SET "link_to_team_wiki" = NULL WHERE regexp_replace("link_to_team_wiki", '[[:cntrl:][:space:]]', '', 'g') ~* '^(javascript|vbscript|data|file|blob):';--> statement-breakpoint
UPDATE "conference" SET "link_to_services_page" = 'https://' || btrim("link_to_services_page") WHERE btrim("link_to_services_page") ~ '^[[:alnum:]-]+([.][[:alnum:]-]+)+(:[0-9]+)?([/?#].*)?$';--> statement-breakpoint
UPDATE "conference" SET "link_to_services_page" = NULL WHERE regexp_replace("link_to_services_page", '[[:cntrl:][:space:]]', '', 'g') ~* '^(javascript|vbscript|data|file|blob):';--> statement-breakpoint
UPDATE "conference" SET "link_to_paper_inbox" = 'https://' || btrim("link_to_paper_inbox") WHERE btrim("link_to_paper_inbox") ~ '^[[:alnum:]-]+([.][[:alnum:]-]+)+(:[0-9]+)?([/?#].*)?$';--> statement-breakpoint
UPDATE "conference" SET "link_to_paper_inbox" = NULL WHERE regexp_replace("link_to_paper_inbox", '[[:cntrl:][:space:]]', '', 'g') ~* '^(javascript|vbscript|data|file|blob):';--> statement-breakpoint
UPDATE "place" SET "website_url" = 'https://' || btrim("website_url") WHERE btrim("website_url") ~ '^[[:alnum:]-]+([.][[:alnum:]-]+)+(:[0-9]+)?([/?#].*)?$';--> statement-breakpoint
UPDATE "place" SET "website_url" = NULL WHERE regexp_replace("website_url", '[[:cntrl:][:space:]]', '', 'g') ~* '^(javascript|vbscript|data|file|blob):';--> statement-breakpoint
UPDATE "school" SET "website" = 'https://' || btrim("website") WHERE btrim("website") ~ '^[[:alnum:]-]+([.][[:alnum:]-]+)+(:[0-9]+)?([/?#].*)?$';--> statement-breakpoint
UPDATE "school" SET "website" = NULL WHERE regexp_replace("website", '[[:cntrl:][:space:]]', '', 'g') ~* '^(javascript|vbscript|data|file|blob):';
