import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class TestDbConnection {
    public static void main(String[] args) {
        String url = "jdbc:postgresql://localhost:5432/iset_events_db";
        String user = "postgres";
        String password = "aycha53719405";
        
        try {
            System.out.println("Tentative de connexion à la base de données...");
            Connection conn = DriverManager.getConnection(url, user, password);
            System.out.println("✅ Connexion réussie à la base de données !");
            conn.close();
        } catch (SQLException e) {
            System.out.println("❌ Erreur de connexion: " + e.getMessage());
        }
    }
}
