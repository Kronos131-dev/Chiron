-- Noctua est retiré de Chiron : ses conversations partent avec lui, et ses messages en cascade.
DELETE FROM conversation WHERE agent = 'NOCTUA';

DROP TABLE noctua_briefing;
