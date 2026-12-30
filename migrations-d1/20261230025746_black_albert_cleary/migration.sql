CREATE TABLE `battles` (
	`id` integer PRIMARY KEY,
	`name` text NOT NULL,
	`year` integer NOT NULL,
	`latitude` real NOT NULL,
	`longitude` real NOT NULL,
	`scale` integer,
	`massacre` integer,
	`theatres` text,
	`summary` text,
	`casualties` text,
	`country_id` integer,
	`winner_id` integer,
	`loser_id` integer,
	`war_id` integer NOT NULL,
	CONSTRAINT `fk_battles_country_id_countries_id_fk` FOREIGN KEY (`country_id`) REFERENCES `countries`(`id`),
	CONSTRAINT `fk_battles_winner_id_countries_id_fk` FOREIGN KEY (`winner_id`) REFERENCES `countries`(`id`),
	CONSTRAINT `fk_battles_loser_id_countries_id_fk` FOREIGN KEY (`loser_id`) REFERENCES `countries`(`id`),
	CONSTRAINT `fk_battles_war_id_wars_id_fk` FOREIGN KEY (`war_id`) REFERENCES `wars`(`id`),
	CONSTRAINT `battles_name_year_unique` UNIQUE(`name`,`year`)
);
--> statement-breakpoint
CREATE TABLE `battles_to_participants` (
	`battle_id` integer NOT NULL,
	`participant_id` integer NOT NULL,
	CONSTRAINT `battles_to_participants_pk` PRIMARY KEY(`battle_id`, `participant_id`),
	CONSTRAINT `fk_battles_to_participants_battle_id_battles_id_fk` FOREIGN KEY (`battle_id`) REFERENCES `battles`(`id`),
	CONSTRAINT `fk_battles_to_participants_participant_id_participants_id_fk` FOREIGN KEY (`participant_id`) REFERENCES `participants`(`id`)
);
--> statement-breakpoint
CREATE TABLE `countries` (
	`id` integer PRIMARY KEY,
	`name` text NOT NULL UNIQUE
);
--> statement-breakpoint
CREATE TABLE `participants` (
	`id` integer PRIMARY KEY,
	`name` text NOT NULL UNIQUE
);
--> statement-breakpoint
CREATE TABLE `wars` (
	`id` integer PRIMARY KEY,
	`name` text NOT NULL UNIQUE,
	`summary` text
);
--> statement-breakpoint
CREATE INDEX `battles_year_idx` ON `battles` (`year`);--> statement-breakpoint
CREATE INDEX `battles_war_year_id_idx` ON `battles` (`war_id`,`year`,`id`);--> statement-breakpoint
CREATE INDEX `battles_country_idx` ON `battles` (`country_id`);--> statement-breakpoint
CREATE INDEX `battles_winner_idx` ON `battles` (`winner_id`);--> statement-breakpoint
CREATE INDEX `battles_loser_idx` ON `battles` (`loser_id`);--> statement-breakpoint
CREATE INDEX `b2p_participant_idx` ON `battles_to_participants` (`participant_id`);