package com.marvellous.MarvellousFullstackPortal.config;

import com.marvellous.MarvellousFullstackPortal.Entity.BatchEntry;
import com.marvellous.MarvellousFullstackPortal.Repository.BatchEntryRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.LocalDate;
import java.util.List;
import java.util.regex.Pattern;

// Fills the batch list shown to students so the "Available Batches" section is
// never empty. Runs at start-up and is safe to run again and again:
//   * an existing batch (Python / Java / PPA) that has no syllabus yet gets its
//     schedule, start date, duration, syllabus and open/full state added.
//     Its name, fees and faculty are NEVER changed.
//   * a sample batch is created only if no batch with that name exists.
//   * once a batch has a syllabus it is left alone, so anything the admin edits
//     afterwards (including opening/closing admissions) is never overwritten.
// Turn it off with  app.seed.demo-batches=false  in application.properties.
@Configuration
public class DemoBatchSeeder
{
    @Value("${app.seed.demo-batches:true}")
    private boolean enabled;

    private record Demo(String key, String name, int fees, boolean open,
                        String schedule, int startInDays, String duration,
                        String syllabus)
    {
    }

    private static final List<Demo> DEMOS = List.of(
            new Demo("python", "Python Programming", 18000, true,
                    "Mon-Fri, 10:00-12:00", 12, "3 months",
                    String.join("\n",
                            "Python basics: variables, data types, operators",
                            "Control flow: if/else, loops, pattern programs",
                            "Functions, modules and packages",
                            "Lists, tuples, sets and dictionaries",
                            "File handling and exception handling",
                            "Object-oriented programming in Python",
                            "Working with libraries: datetime, json, requests",
                            "Mini project and interview preparation")),

            new Demo("java", "Java Programming", 22000, false,
                    "Mon-Sat, 16:00-18:00", -25, "4 months",
                    String.join("\n",
                            "Java fundamentals: JVM, data types, operators",
                            "Control statements, arrays and strings",
                            "OOP: classes, inheritance, polymorphism, abstraction",
                            "Exception handling and packages",
                            "Collections framework and generics",
                            "Multithreading and I/O streams",
                            "JDBC and database connectivity",
                            "Mini project and interview preparation")),

            new Demo("ppa", "PPA", 15000, true,
                    "Tue-Thu-Sat, 18:00-20:00", 20, "2 months",
                    String.join("\n",
                            "Logic building and problem solving approach",
                            "Pattern printing and number programs",
                            "Arrays and strings problems",
                            "Recursion and backtracking basics",
                            "Searching and sorting algorithms",
                            "Time and space complexity",
                            "Practice tests and mock interviews")),

            new Demo("web", "Full Stack Web Development", 30000, true,
                    "Mon-Fri, 18:00-20:00", 30, "5 months",
                    String.join("\n",
                            "HTML, CSS and responsive design",
                            "JavaScript (ES6+) and DOM",
                            "React: components, hooks, routing",
                            "Spring Boot REST APIs",
                            "MongoDB and data modelling",
                            "JWT authentication and role-based access",
                            "Deployment basics and Git workflow",
                            "Capstone project"))
    );

    @Bean
    public CommandLineRunner seedDemoBatches(BatchEntryRepository batchRepository)
    {
        return args ->
        {
            if(!enabled)
                return;

            List<BatchEntry> existing = batchRepository.findAll();

            for(Demo demo : DEMOS)
            {
                // whole-word match: "Java" must not match "JavaScript"
                Pattern word = Pattern.compile(
                        "\\b" + Pattern.quote(demo.key()) + "\\b",
                        Pattern.CASE_INSENSITIVE);

                BatchEntry match = null;

                for(BatchEntry batch : existing)
                {
                    if(batch.getName() != null &&
                            word.matcher(batch.getName()).find())
                    {
                        match = batch;
                        break;
                    }
                }

                if(match == null)
                {
                    // Only the three course keys the admin already uses are
                    // matched by name; create the sample batch if it is missing
                    boolean sameName = existing.stream().anyMatch(batch ->
                            demo.name().equalsIgnoreCase(batch.getName()));

                    if(sameName)
                        continue;

                    BatchEntry created = new BatchEntry();

                    created.setName(demo.name());
                    created.setFees(demo.fees());
                    fill(created, demo);

                    batchRepository.save(created);
                    continue;
                }

                if(match.getSyllabus() == null || match.getSyllabus().isBlank())
                {
                    fill(match, demo);
                    batchRepository.save(match);
                }
            }
        };
    }

    private void fill(BatchEntry batch, Demo demo)
    {
        batch.setSchedule(demo.schedule());
        batch.setStartDate(LocalDate.now().plusDays(demo.startInDays()));
        batch.setDuration(demo.duration());
        batch.setSyllabus(demo.syllabus());
        batch.setAdmissionOpen(demo.open());
    }
}
