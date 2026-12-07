-- CreateTable
CREATE TABLE "solo_invitations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "solo_post_id" TEXT NOT NULL,
    "team_post_id" TEXT NOT NULL,
    "sender_id" TEXT NOT NULL,
    "recipient_id" TEXT NOT NULL,
    "role_offered" TEXT NOT NULL,
    "message" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "solo_invitations_solo_post_id_fkey" FOREIGN KEY ("solo_post_id") REFERENCES "solo_posts" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "solo_invitations_team_post_id_fkey" FOREIGN KEY ("team_post_id") REFERENCES "team_posts" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "solo_invitations_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "solo_invitations_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "solo_invitations_recipient_id_status_idx" ON "solo_invitations"("recipient_id", "status");

-- CreateIndex
CREATE INDEX "solo_invitations_sender_id_status_idx" ON "solo_invitations"("sender_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "solo_invitations_solo_post_id_team_post_id_key" ON "solo_invitations"("solo_post_id", "team_post_id");
