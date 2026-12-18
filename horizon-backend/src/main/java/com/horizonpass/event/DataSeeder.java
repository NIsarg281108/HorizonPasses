package com.horizonpass.event;

import com.horizonpass.user.User;
import com.horizonpass.user.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Configuration
public class DataSeeder {

    private static final BigDecimal CURRENT_CATALOG_PRICE_INCREASE = new BigDecimal("500.00");

    @Bean
    @Profile({"dev", "local"})
    CommandLineRunner seed(
            EventRepository eventRepo,
            UserRepository userRepo,
            PasswordEncoder passwordEncoder,
            TmdbEnrichmentService tmdb,
            @Value("${app.seed.admin-password:admin123}") String adminPassword,
            @Value("${app.seed.demo-password:demo1234}") String demoPassword
    ) {
        return args -> {
            // Seeded admin account
            if (userRepo.findByEmail("admin@horizonpass.com").isEmpty()) {
                User admin = new User();
                admin.setName("Admin User");
                admin.setEmail("admin@horizonpass.com");
                admin.setPassword(passwordEncoder.encode(adminPassword));
                admin.setPhone("9999999999");
                admin.setAge(30);
                admin.setRole("admin");
                userRepo.save(admin);
            }

            // Demo regular user
            if (userRepo.findByEmail("demo@horizonpass.com").isEmpty()) {
                User demo = new User();
                demo.setName("Demo User");
                demo.setEmail("demo@horizonpass.com");
                demo.setPassword(passwordEncoder.encode(demoPassword));
                demo.setPhone("9876543210");
                demo.setAge(25);
                demo.setRole("user");
                userRepo.save(demo);
            }

            for (EventSeed seed : eventCatalog()) {
                Event event = eventRepo
                        .findFirstByTitleIgnoreCaseAndCategoryIgnoreCase(seed.title(), seed.category())
                        .orElseGet(seed::toEvent);
                boolean dateRefreshed = false;

                if (event.getDate() == null || !event.getDate().isAfter(LocalDate.now())) {
                    event.setDate(LocalDate.now().plusDays(seed.daysFromNow()));
                    dateRefreshed = true;
                }

                if ("Movies".equalsIgnoreCase(seed.category())
                        && (event.getTmdbId() == null
                        || event.getImageUrl() == null || event.getImageUrl().isBlank()
                        || event.getTrailerUrl() == null || event.getTrailerUrl().isBlank())) {
                    tmdb.enrichMovie(event, true);
                }

                if (event.getId() == null || dateRefreshed || "Movies".equalsIgnoreCase(seed.category())) {
                    eventRepo.save(event);
                }
            }
        };
    }

    private static List<EventSeed> eventCatalog() {
        return List.of(
                new EventSeed("Interstellar IMAX Re-Release", "Movies", "Experience the epic space journey in IMAX.", 3, "19:00", "Galaxy Cinema Hall 3", "25", 150, 80, null, "10:00,13:00,16:00,19:00,22:00", null, null),
                new EventSeed("The Dark Knight Returns", "Movies", "Batman faces his greatest challenge.", 5, "18:30", "PVR Cinemas", "20", 120, 45, null, "12:00,15:00,18:30,21:00", null, null),
                new EventSeed("Hamlet - Live Theatre", "Plays", "Shakespeare's classic tragedy performed live.", 7, "19:30", "National Theatre", "45", 200, 90, "https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&q=85", "18:00,20:00", null, null),
                new EventSeed("The Lion King Musical", "Plays", "The award-winning musical.", 9, "19:00", "Grand Theatre", "65", 300, 120, "https://images.unsplash.com/photo-1460723237483-7a6dc9d0b212?auto=format&fit=crop&w=1200&q=85", "14:00,19:00", null, null),
                new EventSeed("Pottery Workshop", "Activities", "Learn the art of pottery in a 2-hour session.", 11, "10:00", "Art Studio Downtown", "30", 20, 5, "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1200&q=85", "10:00,14:00", null, null),
                new EventSeed("City Bike Tour", "Activities", "Explore the city on two wheels.", 13, "09:00", "Central Park", "15", 50, 20, "https://images.unsplash.com/photo-1541625602330-2277a4c46182?auto=format&fit=crop&w=1200&q=85", "09:00,11:00", null, null),
                new EventSeed("Standup Comedy Night", "Shows", "An evening of laughter with top comedians.", 15, "20:00", "Laugh Factory", "35", 100, 30, "https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=1200&q=85", "19:00,21:00", null, null),
                new EventSeed("Rock Concert: Coldplay Tribute", "Shows", "Live tribute band performing Coldplay hits.", 17, "21:00", "Stadium Arena", "55", 500, 200, "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=85", "20:00,22:00", null, null),
                new EventSeed("Sunset Beach Resort – Weekend Getaway", "Resorts & Hotels", "Two nights in a deluxe suite with ocean view.", 19, "14:00", "Horizon Beach Resort", "300", 40, 15, "https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1200&q=85", null, "Standard,Deluxe,Suite", "Pool,Spa,Restaurant"),
                new EventSeed("Mountain View Lodge", "Resorts & Hotels", "Cozy lodge with mountain views.", 21, "15:00", "Alpine Lodge", "180", 25, 10, "https://images.unsplash.com/photo-1518732714860-b62714ce0c59?auto=format&fit=crop&w=1200&q=85", null, "Standard,Deluxe", "Fireplace,Hiking Trails"),
                new EventSeed("Oppenheimer – IMAX Experience", "Movies", "The story of J. Robert Oppenheimer and the atomic bomb.", 23, "18:00", "Cineplex IMAX", "28", 180, 60, null, "12:00,15:30,18:00,21:00", null, null),
                new EventSeed("Dune: Part Two", "Movies", "Paul Atreides unites with Chani and the Fremen.", 25, "19:30", "PVR Cinemas", "22", 200, 120, null, "13:00,16:00,19:30,22:30", null, null),
                new EventSeed("The Batman", "Movies", "Batman ventures into Gotham City's underworld.", 27, "20:00", "IMAX Cinema Hall", "30", 250, 100, null, "14:00,17:30,20:00,23:00", null, null),
                new EventSeed("Inception (Re-Release)", "Movies", "A thief who steals corporate secrets through dream-sharing.", 29, "18:30", "Cinepolis", "18", 150, 75, null, "11:00,14:30,18:30,21:30", null, null),
                new EventSeed("Wicked – The Musical", "Plays", "The untold story of the witches of Oz.", 31, "19:00", "Broadway Theatre", "80", 400, 150, "https://images.unsplash.com/photo-1516307365426-bea591f05011?auto=format&fit=crop&w=1200&q=85", "14:00,19:00", null, null),
                new EventSeed("The Phantom of the Opera", "Plays", "A mysterious figure terrorizes the Paris Opera House.", 33, "20:00", "Majestic Theatre", "70", 350, 200, "https://images.unsplash.com/photo-1580809361436-42a7ec204889?auto=format&fit=crop&w=1200&q=85", "19:00,22:00", null, null),
                new EventSeed("Hamilton", "Plays", "The story of America's Founding Father Alexander Hamilton.", 35, "18:30", "National Theatre", "90", 500, 250, "https://images.unsplash.com/photo-1507924538820-ede94a04019d?auto=format&fit=crop&w=1200&q=85", "14:30,18:30", null, null),
                new EventSeed("Death of a Salesman", "Plays", "A classic American play by Arthur Miller.", 37, "19:30", "Old Vic Theatre", "55", 250, 100, "https://images.unsplash.com/photo-1513106580091-1d82408b8cd6?auto=format&fit=crop&w=1200&q=85", "18:00,20:30", null, null),
                new EventSeed("Ed Sheeran – Live in Concert", "Shows", "Global superstar Ed Sheeran performs his greatest hits.", 39, "20:00", "Wembley Stadium", "120", 2000, 800, "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=1200&q=85", "19:00,21:00", null, null),
                new EventSeed("Kevin Hart – Standup Comedy", "Shows", "Hilarious standup comedy by Kevin Hart.", 41, "21:00", "Laugh Factory", "65", 300, 120, "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=85", "20:00,22:00", null, null),
                new EventSeed("Coldplay – Music of the Spheres Tour", "Shows", "Experience Coldplay live with their spectacular visuals.", 43, "20:00", "Stadium Arena", "150", 3000, 1500, "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1200&q=85", "19:30", null, null),
                new EventSeed("Magic Mike Live", "Shows", "The hottest night out in entertainment.", 45, "22:00", "The Hippodrome", "75", 400, 200, "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=85", "21:00,23:00", null, null),
                new EventSeed("Lakeside Luxury Resort", "Resorts & Hotels", "Serene lakeside retreat with premium amenities.", 47, "15:00", "Lake View Resort", "250", 30, 12, "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=85", null, "Standard,Deluxe,Villa", "Swimming Pool,Boating,Restaurant"),
                new EventSeed("Royal Heritage Palace Hotel", "Resorts & Hotels", "Experience royal luxury in a restored palace.", 49, "13:00", "Heritage Palace Hotel", "400", 20, 8, "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1200&q=85", null, "Deluxe Room,Suite,Royal Suite", "Spa,Fine Dining,Guided Tours"),
                new EventSeed("Mountain Adventure Lodge", "Resorts & Hotels", "Cozy lodge perfect for adventure seekers.", 51, "14:00", "Alpine Adventure Lodge", "180", 25, 15, "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1200&q=85", null, "Standard,Deluxe", "Fireplace,Trekking,Campfire"),
                new EventSeed("Tropical Paradise Resort", "Resorts & Hotels", "All-inclusive beachfront resort with water sports.", 53, "12:00", "Palm Beach Resort", "350", 50, 20, "https://images.unsplash.com/photo-1573843981267-be1999ff37cd?auto=format&fit=crop&w=1200&q=85", null, "Garden View,Ocean View,Suite", "Beach Access,Snorkeling,Bar"),
                new EventSeed("Hot Air Balloon Ride", "Activities", "Experience the city from above at sunrise.", 55, "06:00", "City Outskirts", "150", 15, 8, "https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?auto=format&fit=crop&w=1200&q=85", "06:00,16:00", null, null),
                new EventSeed("Sushi Making Workshop", "Activities", "Learn to make authentic sushi with a master chef.", 57, "17:00", "Tokyo Kitchen Studio", "60", 12, 5, "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1200&q=85", "15:00,17:00,19:00", null, null)
        );
    }

    private record EventSeed(
            String title,
            String category,
            String description,
            int daysFromNow,
            String time,
            String venue,
            String price,
            int totalTickets,
            int availableTickets,
            String imageUrl,
            String showtimes,
            String roomTypes,
            String facilities
    ) {
        private Event toEvent() {
            Event event = new Event();
            event.setTitle(title);
            event.setCategory(category);
            event.setDescription(description);
            event.setDate(LocalDate.now().plusDays(daysFromNow));
            event.setTime(time);
            event.setVenue(venue);
            event.setPrice(new BigDecimal(price).add(CURRENT_CATALOG_PRICE_INCREASE));
            event.setTotalTickets(totalTickets);
            event.setAvailableTickets(availableTickets);
            event.setImageUrl(imageUrl);
            event.setShowtimes(showtimes);
            event.setRoomTypes(roomTypes);
            event.setFacilities(facilities);
            return event;
        }
    }
}
