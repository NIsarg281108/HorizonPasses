package com.horizonpass.event;

import org.junit.jupiter.api.Test;
import org.springframework.boot.ApplicationArguments;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@SuppressWarnings("null")
class ExistingEventPriceMigrationTest {

    @Test
    void increasesExistingEventPricesOnlyWhenMigrationIsFirstApplied() {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        when(jdbcTemplate.update(
                eq("INSERT IGNORE INTO app_data_migrations (migration_key) VALUES (?)"),
                eq("increase-existing-event-prices-by-500")
        )).thenReturn(1);
        ExistingEventPriceMigration migration = new ExistingEventPriceMigration(jdbcTemplate);

        migration.run(mock(ApplicationArguments.class));

        verify(jdbcTemplate).update("UPDATE events SET price = price + 500 WHERE price IS NOT NULL");
    }

    @Test
    void doesNotIncreaseExistingEventPricesAgain() {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        when(jdbcTemplate.update(
                eq("INSERT IGNORE INTO app_data_migrations (migration_key) VALUES (?)"),
                eq("increase-existing-event-prices-by-500")
        )).thenReturn(0);
        ExistingEventPriceMigration migration = new ExistingEventPriceMigration(jdbcTemplate);

        migration.run(mock(ApplicationArguments.class));

        verify(jdbcTemplate, never()).update(any(String.class));
    }
}
