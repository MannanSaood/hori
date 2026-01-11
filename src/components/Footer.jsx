import { MapPin, Mail, Phone, Clock } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-[#45C5BE] text-white py-12">
      <div className="container mx-auto px-6">
        <div className="flex flex-col gap-4">
          <div className="flex items-center">
            {/* Fixed-width icon container */}
            <div className="w-5 flex-none">
              <MapPin className="h-5 w-5" />
            </div>
            <span className="ml-2"># 175, Seppings Road,2nd Floor Above Ambika TVS Motors, Shivaji Nagar,Bangalore-560001</span>
          </div>

          <div className="flex items-center">
            <div className="w-5 flex-none">
              <Mail className="h-5 w-5" />
            </div>
            <span className="ml-2">contact@hori.com</span>
          </div>

          <div className="flex items-center">
            <div className="w-5 flex-none">
              <Phone className="h-5 w-5" />
            </div>
            <span className="ml-2">+91 81231 68118</span>
          </div>

          <div className="flex items-center">
            <div className="w-5 flex-none">
              <Clock className="h-5 w-5" />
            </div>
            <span className="ml-2">Mon - Fri: 9:00 AM - 6:00 PM</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;