CREATE TABLE `scores` (
	`mode` text NOT NULL,
	`difficulty` integer NOT NULL,
	`owner` text NOT NULL,
	`score` integer NOT NULL,
	`tie` integer NOT NULL,
	`achieved` integer NOT NULL,
	PRIMARY KEY(`mode`, `difficulty`, `owner`)
);
--> statement-breakpoint
CREATE INDEX `standings` ON `scores` (`mode`,`difficulty`,`score`,`tie`,`achieved`);