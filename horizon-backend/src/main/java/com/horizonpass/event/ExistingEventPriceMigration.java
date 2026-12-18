package com.horizonpass.event;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class ExistingEventPriceMigration implements ApplicationRunner {

    private static final String MIGRATION_KEY = "increase-existing-event-prices-by-500";

    private final JdbcTemplate jdbcTemplate;

    public ExistingEventPriceMigration(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS app_data_migrations (
                    migration_key VARCHAR(100) NOT NULL PRIMARY KEY,
                    applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
                """);

        int migrationClaimed = jdbcTemplate.update(
                "INSERT IGNORE INTO app_data_migrations (migration_key) VALUES (?)",
                MIGRATION_KEY
        );
        if (migrationClaimed == 1) {
            jdbcTemplate.update("UPDATE events SET price = price + 500 WHERE price IS NOT NULL");
        }
    }
}
