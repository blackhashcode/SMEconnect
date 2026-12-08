-- Members can choose the language for emails and server messages.
ALTER TABLE "user" ADD COLUMN "locale" TEXT NOT NULL DEFAULT 'en';
