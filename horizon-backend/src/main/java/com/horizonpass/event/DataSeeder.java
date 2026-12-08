package com.horizonpass.event;

import com.horizonpass.user.User;
import com.horizonpass.user.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Configuration
public class DataSeeder {

    // Notice we added "UserRepository userRepository" to the parameters here
    @Bean
    CommandLineRunner seedEvents(EventRepository repo, UserRepository userRepository) {
        return args -> {
            // 1. Seed Events
            if (repo.count() > 0) {
                System.out.println("[DataSeeder] Events already present — skipping seed.");
            } else {
                Event dune = new Event();
                dune.setTitle("Dune: Part Two");
                dune.setCategory("Movies");
                dune.setDescription("Paul Atreides unites with the Fremen to wage war against the House Harkonnen.");
                dune.setDate(LocalDate.now().plusDays(3));
                dune.setTime("19:30");
                dune.setVenue("PVR ICON, Phoenix Palladium");
                dune.setPrice(new BigDecimal("450.00"));
                dune.setTotalTickets(120);
                dune.setAvailableTickets(120);
                dune.setImageUrl("https://image.tmdb.org/t/p/w780/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg");
                dune.setShowtimes("10:30,14:00,19:30");

                Event mousetrap = new Event();
                mousetrap.setTitle("The Mousetrap");
                mousetrap.setCategory("Plays");
                mousetrap.setDescription("Agatha Christie's record-breaking whodunnit, staged in a snowbound guesthouse.");
                mousetrap.setDate(LocalDate.now().plusDays(6));
                mousetrap.setTime("18:00");
                mousetrap.setVenue("Prithvi Theatre, Mumbai");
                mousetrap.setPrice(new BigDecimal("650.00"));
                mousetrap.setTotalTickets(80);
                mousetrap.setAvailableTickets(80);
                mousetrap.setImageUrl("https://images.unsplash.com/photo-1503095396549-807759245b35");

                Event coralBay = new Event();
                coralBay.setTitle("Coral Bay Luxury Resort");
                coralBay.setCategory("Resorts & Hotels");
                coralBay.setDescription("Beachfront suites, infinity pool, and an award-winning spa on the Konkan coast.");
                coralBay.setDate(LocalDate.now().plusDays(10));
                coralBay.setTime("14:00");
                coralBay.setVenue("Alibaug, Maharashtra");
                coralBay.setPrice(new BigDecimal("12500.00"));
                coralBay.setTotalTickets(20);
                coralBay.setAvailableTickets(20);
                coralBay.setImageUrl("https://images.unsplash.com/photo-1582719478250-c89cae4dc85b");
                coralBay.setRoomTypes("Standard,Deluxe,Suite");
                coralBay.setFacilities("Pool,Spa,Fine Dining,Beach Access");

                repo.saveAll(List.of(dune, mousetrap, coralBay));
                System.out.println("[DataSeeder] Inserted 3 sample events.");
            }

            // 2. Seed Admin User
            if (userRepository.findByEmail("admin@horizonpass.com").isEmpty()) {
                User admin = new User();
                admin.setName("Admin User");
                admin.setEmail("admin@horizonpass.com");
                admin.setPassword("admin123"); // We will hash this in a later step!
                admin.setRole("admin");
                userRepository.save(admin);
                System.out.println("[DataSeeder] Created default admin: admin@horizonpass.com / admin123");
            }
        };
    }
}