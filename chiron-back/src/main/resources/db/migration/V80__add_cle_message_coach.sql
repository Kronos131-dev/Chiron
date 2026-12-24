-- Clé envoyée par l'écran avec chaque message au coach, portée par la réponse qu'elle a reçue.
-- Un message renvoyé après une coupure retrouve cette réponse au lieu d'être rejoué, donc sans
-- enregistrer deux fois une série ou un repas.
ALTER TABLE conversation_message ADD COLUMN cle VARCHAR(60);

CREATE UNIQUE INDEX uq_conversation_message_cle ON conversation_message (conversation_id, cle)
    WHERE cle IS NOT NULL;
