CREATE TABLE `ai_weekly_summaries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`weekStart` timestamp NOT NULL,
	`weekEnd` timestamp NOT NULL,
	`summaryTh` text NOT NULL,
	`summaryEn` text NOT NULL,
	`insights` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ai_weekly_summaries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `districts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nameTh` varchar(128) NOT NULL,
	`nameEn` varchar(128) NOT NULL,
	`code` varchar(16) NOT NULL,
	`latitude` decimal(10,7),
	`longitude` decimal(10,7),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `districts_id` PRIMARY KEY(`id`),
	CONSTRAINT `districts_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `report_status_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`reportId` int NOT NULL,
	`fromStatus` varchar(32),
	`toStatus` varchar(32) NOT NULL,
	`changedBy` int NOT NULL,
	`note` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `report_status_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `reports` MODIFY COLUMN `status` enum('pending','in_progress','resolved','citizen_verification','closed','rejected') NOT NULL DEFAULT 'pending';--> statement-breakpoint
ALTER TABLE `comments` ADD `isModerated` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `comments` ADD `moderatedBy` int;--> statement-breakpoint
ALTER TABLE `comments` ADD `moderatedAt` timestamp;--> statement-breakpoint
ALTER TABLE `reports` ADD `district` varchar(128);--> statement-breakpoint
ALTER TABLE `reports` ADD `impactScore` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `reports` ADD `impactFactors` json;--> statement-breakpoint
ALTER TABLE `reports` ADD `aiSeverityScore` int;--> statement-breakpoint
ALTER TABLE `reports` ADD `assignedTo` int;--> statement-breakpoint
ALTER TABLE `reports` ADD `verifiedAt` timestamp;--> statement-breakpoint
ALTER TABLE `reports` ADD `closedAt` timestamp;