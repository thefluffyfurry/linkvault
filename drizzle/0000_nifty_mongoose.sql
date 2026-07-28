CREATE TABLE `link_hits` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`link_id` integer NOT NULL,
	`ip_hash` text NOT NULL,
	`referrer` text,
	`user_agent` text,
	`blocked_reason` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`link_id`) REFERENCES `links`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `hits_link_idx` ON `link_hits` (`link_id`);--> statement-breakpoint
CREATE INDEX `hits_link_ip_idx` ON `link_hits` (`link_id`,`ip_hash`);--> statement-breakpoint
CREATE TABLE `links` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`owner_email` text NOT NULL,
	`title` text NOT NULL,
	`slug` text NOT NULL,
	`destination` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`redirect_type` integer DEFAULT 302 NOT NULL,
	`password_hash` text,
	`total_limit` integer,
	`per_ip_limit` integer,
	`cooldown_minutes` integer,
	`starts_at` integer,
	`expires_at` integer,
	`show_warning` integer DEFAULT false NOT NULL,
	`clicks` integer DEFAULT 0 NOT NULL,
	`blocked` integer DEFAULT 0 NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `links_slug_unique` ON `links` (`slug`);--> statement-breakpoint
CREATE INDEX `links_owner_idx` ON `links` (`owner_email`);--> statement-breakpoint
CREATE TABLE `site_pages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`site_id` integer NOT NULL,
	`title` text NOT NULL,
	`slug` text DEFAULT 'home' NOT NULL,
	`heading` text NOT NULL,
	`intro` text DEFAULT '' NOT NULL,
	`body` text DEFAULT '' NOT NULL,
	`button_label` text DEFAULT 'Learn more' NOT NULL,
	`button_url` text DEFAULT '#' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`site_id`) REFERENCES `sites`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `site_pages_site_slug_unique` ON `site_pages` (`site_id`,`slug`);--> statement-breakpoint
CREATE INDEX `site_pages_site_idx` ON `site_pages` (`site_id`);--> statement-breakpoint
CREATE TABLE `sites` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`owner_email` text NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`theme` text DEFAULT 'classic' NOT NULL,
	`accent` text DEFAULT '#35668f' NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sites_slug_unique` ON `sites` (`slug`);--> statement-breakpoint
CREATE INDEX `sites_owner_idx` ON `sites` (`owner_email`);